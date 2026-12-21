import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button, Card } from '@/shared/ui';
import {
  BACKGROUND_SOURCES,
  IMAGE_BLUR_RANGE,
  IMAGE_DIM_RANGE,
  SOURCE_LABELS,
} from '../lib/backgroundSettings';
import { createObjectUrl, revokeObjectUrl } from '../lib/imageDecode';
import { MAX_IMAGE_BYTES } from '../lib/imageStorage';
import { useBackgroundStore } from '../store/backgroundStore';
import { useImageStore } from '../store/imageStore';

const MAX_SIZE_MB = Math.round(MAX_IMAGE_BYTES / (1024 * 1024));

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

export function ImageGalleryCard() {
  const source = useBackgroundStore((state) => state.source);
  const activeImageId = useBackgroundStore((state) => state.activeImageId);
  const imageDim = useBackgroundStore((state) => state.imageDim);
  const imageBlur = useBackgroundStore((state) => state.imageBlur);
  const setSource = useBackgroundStore((state) => state.setSource);
  const setActiveImage = useBackgroundStore((state) => state.setActiveImage);
  const setImageDim = useBackgroundStore((state) => state.setImageDim);
  const setImageBlur = useBackgroundStore((state) => state.setImageBlur);

  const items = useImageStore((state) => state.items);
  const status = useImageStore((state) => state.status);
  const error = useImageStore((state) => state.error);
  const load = useImageStore((state) => state.load);
  const add = useImageStore((state) => state.add);
  const remove = useImageStore((state) => state.remove);
  const rename = useImageStore((state) => state.rename);
  const getBlob = useImageStore((state) => state.getBlob);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  // Превью пересоздаём только когда меняется набор идентификаторов, а не на каждое переименование
  const imageIds = items.map((item) => item.id).join(',');

  useEffect(() => {
    if (imageIds === '') {
      setThumbs({});

      return;
    }

    const ids = imageIds.split(',').map(Number);
    let cancelled = false;
    const created: string[] = [];

    void (async () => {
      const blobs = await Promise.all(ids.map((id) => getBlob(id)));

      if (cancelled) {
        return;
      }

      const next: Record<number, string> = {};

      ids.forEach((id, index) => {
        const blob = blobs[index];

        if (!blob) {
          return;
        }

        const url = createObjectUrl(blob);

        if (url) {
          created.push(url);
          next[id] = url;
        }
      });

      setThumbs(next);
    })();

    return () => {
      cancelled = true;

      for (const url of created) {
        revokeObjectUrl(url);
      }
    };
  }, [imageIds, getBlob]);

  const handleFiles = (files: FileList | null): void => {
    const file = files?.[0];

    if (file) {
      void add(file);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setDragOver(false);
    handleFiles(event.dataTransfer.files);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>): void => {
    handleFiles(event.target.files);
    event.target.value = '';
  };

  const imageActive = source === 'image';

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-ink">Своё изображение</h2>
        <p className="text-xs text-muted">
          Картинки хранятся в IndexedDB браузера и не покидают устройство
        </p>
      </div>

      <div role="radiogroup" aria-label="Источник фона" className="flex flex-wrap gap-2">
        {BACKGROUND_SOURCES.map((id) => {
          const selected = id === source;

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setSource(id)}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-sm transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                selected
                  ? 'border-accent bg-accent text-accent-contrast shadow-sm'
                  : 'border-line bg-surface-solid text-muted hover:text-ink',
              )}
            >
              {SOURCE_LABELS[id]}
            </button>
          );
        })}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-xl border border-dashed p-4 text-center transition-colors duration-200',
          dragOver ? 'border-accent bg-surface-muted' : 'border-line',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Загрузить изображение"
        />
        <p className="text-sm text-muted">
          Перетащите изображение сюда или{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-lg font-medium text-accent underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            выберите файл
          </button>
        </p>
        <p className="mt-1 text-xs text-muted">JPG, PNG, WebP или GIF до {MAX_SIZE_MB} МБ</p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-danger"
        >
          {error}
        </p>
      ) : null}

      {status === 'loading' ? (
        <p className="text-xs text-muted">Читаем хранилище браузера</p>
      ) : null}

      {items.length === 0 ? (
        <p className="text-xs text-muted">
          Изображений пока нет — загрузите первое, и оно сразу станет фоном.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => {
            const active = imageActive && item.id === activeImageId;
            const thumb = thumbs[item.id];

            return (
              <li
                key={item.id}
                className={cn(
                  'flex flex-col gap-2 rounded-xl border p-2 transition-colors duration-200',
                  active ? 'border-accent' : 'border-line',
                )}
              >
                <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg bg-surface-muted">
                  {thumb ? (
                    <img src={thumb} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-mono text-xs text-muted">
                      {item.width}×{item.height}
                    </span>
                  )}
                </div>

                <input
                  defaultValue={item.name}
                  aria-label="Название изображения"
                  onBlur={(event) => void rename(item.id, event.target.value)}
                  className="h-9 rounded-lg border border-line bg-surface-solid px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                />

                <p className="font-mono text-xs text-muted">
                  {item.width}×{item.height} · {formatSize(item.sizeBytes)}
                  {active ? ' · активный фон' : ''}
                </p>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={active ? 'primary' : 'secondary'}
                    onClick={() => setActiveImage(item.id)}
                  >
                    Сделать фоном
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void remove(item.id)}>
                    Удалить
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {imageActive && activeImageId === null ? (
        <p className="text-xs text-muted">
          Изображение не выбрано — пока показан фон темы. Выберите картинку из списка выше.
        </p>
      ) : null}

      {imageActive ? (
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between text-sm font-medium text-ink">
              Затемнение
              <span className="font-mono text-xs text-muted">{Math.round(imageDim * 100)}%</span>
            </span>
            <input
              type="range"
              min={Math.round(IMAGE_DIM_RANGE.min * 100)}
              max={Math.round(IMAGE_DIM_RANGE.max * 100)}
              step={5}
              value={Math.round(imageDim * 100)}
              onChange={(event) => setImageDim(Number(event.target.value) / 100)}
              className="w-full accent-[var(--accent)]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between text-sm font-medium text-ink">
              Размытие
              <span className="font-mono text-xs text-muted">{imageBlur} px</span>
            </span>
            <input
              type="range"
              min={IMAGE_BLUR_RANGE.min}
              max={IMAGE_BLUR_RANGE.max}
              step={1}
              value={imageBlur}
              onChange={(event) => setImageBlur(Number(event.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>
        </div>
      ) : null}
    </Card>
  );
}
