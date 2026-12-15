import type { BackgroundImageRecord } from '@/shared/db/database';

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

const FALLBACK_NAME = 'Изображение';

/**
 * Dexie импортируется динамически: библиотека тяжёлая (~34 КБ gzip), а нужна только когда
 * пользователь открывает галерею изображений. В стартовый бандл она не попадает.
 */
async function images() {
  const { db } = await import('@/shared/db/database');

  return db.images;
}

export interface StoredImageMeta {
  id: number;
  name: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

/** Ошибка, текст которой можно показать пользователю как есть */
export class ImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageValidationError';
  }
}

async function readDimensions(blob: Blob): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap !== 'function') {
    return { width: 0, height: 0 };
  }

  try {
    const bitmap = await createImageBitmap(blob);
    const size = { width: bitmap.width, height: bitmap.height };

    bitmap.close();

    return size;
  } catch {
    return { width: 0, height: 0 };
  }
}

function toMeta(id: number, record: BackgroundImageRecord): StoredImageMeta {
  return {
    id,
    name: record.name,
    width: record.width,
    height: record.height,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
  };
}

export async function listImages(): Promise<StoredImageMeta[]> {
  const table = await images();
  const records = await table.orderBy('createdAt').reverse().toArray();

  return records.flatMap((record) => (record.id === undefined ? [] : [toMeta(record.id, record)]));
}

export async function addImage(blob: Blob, name?: string): Promise<StoredImageMeta> {
  if (!blob.type.startsWith('image/')) {
    throw new ImageValidationError('Можно загружать только изображения');
  }

  if (blob.size > MAX_IMAGE_BYTES) {
    throw new ImageValidationError(
      `Файл больше ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} МБ — выберите изображение меньшего размера`,
    );
  }

  const { width, height } = await readDimensions(blob);

  if (width === 0 || height === 0) {
    throw new ImageValidationError(
      'Не удалось прочитать изображение: файл повреждён или формат не поддерживается',
    );
  }

  const record: BackgroundImageRecord = {
    name: (name ?? '').trim() || FALLBACK_NAME,
    blob,
    width,
    height,
    sizeBytes: blob.size,
    createdAt: Date.now(),
  };
  const table = await images();
  const id = await table.add(record);

  return toMeta(id, record);
}

export async function getImageBlob(id: number): Promise<Blob | undefined> {
  const table = await images();
  const record = await table.get(id);

  return record?.blob;
}

export async function removeImage(id: number): Promise<void> {
  const table = await images();

  await table.delete(id);
}

export async function renameImage(id: number, name: string): Promise<void> {
  const table = await images();

  await table.update(id, { name: name.trim() || FALLBACK_NAME });
}
