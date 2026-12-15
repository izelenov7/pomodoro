import { useUiStore } from '@/app/store/uiStore';
import { cn } from '@/shared/lib/utils';
import { Card } from '@/shared/ui';
import { OVERLAY_RANGE, SPEED_RANGE } from '../lib/backgroundSettings';
import { BACKGROUND_EFFECTS, EFFECT_LABELS, presetsForScheme } from '../lib/presets';
import { useBackgroundStore } from '../store/backgroundStore';

export function BackgroundSettingsCard() {
  const theme = useUiStore((state) => state.theme);
  const presetId = useBackgroundStore((state) => state.presetId);
  const effect = useBackgroundStore((state) => state.effect);
  const overlayOpacity = useBackgroundStore((state) => state.overlayOpacity);
  const speed = useBackgroundStore((state) => state.speed);
  const animate = useBackgroundStore((state) => state.animate);
  const setPreset = useBackgroundStore((state) => state.setPreset);
  const setEffect = useBackgroundStore((state) => state.setEffect);
  const setOverlayOpacity = useBackgroundStore((state) => state.setOverlayOpacity);
  const setSpeed = useBackgroundStore((state) => state.setSpeed);
  const setAnimate = useBackgroundStore((state) => state.setAnimate);

  const presets = presetsForScheme(theme);

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">Фон</h2>
          <p className="text-xs text-muted">
            Динамический фон рисуется на canvas: пресет задаёт палитру, эффект — движение
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={animate}
            onChange={(event) => setAnimate(event.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Анимация фона
        </label>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-sm font-medium text-ink">Пресет</span>
        <div role="radiogroup" aria-label="Пресет фона" className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const selected = preset.id === presetId;

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setPreset(preset.id)}
                className={cn(
                  'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition-all duration-200',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                  selected
                    ? 'border-accent bg-accent text-accent-contrast shadow-sm'
                    : 'border-line bg-surface-solid text-muted hover:text-ink',
                )}
              >
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  {preset.accents.map((color) => (
                    <span
                      key={color}
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                {preset.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted">
          Показаны пресеты текущей темы — переключите тему кнопкой в шапке, чтобы увидеть остальные.
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-sm font-medium text-ink">Эффект</span>
        <div role="radiogroup" aria-label="Эффект фона" className="flex flex-wrap gap-2">
          {BACKGROUND_EFFECTS.map((id) => {
            const selected = id === effect;

            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setEffect(id)}
                className={cn(
                  'rounded-xl border px-3 py-1.5 text-sm transition-all duration-200',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                  selected
                    ? 'border-accent bg-accent text-accent-contrast shadow-sm'
                    : 'border-line bg-surface-solid text-muted hover:text-ink',
                )}
              >
                {EFFECT_LABELS[id]}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <span className="flex items-center justify-between text-sm font-medium text-ink">
          Плотность оверлея
          <span className="font-mono text-xs text-muted">{Math.round(overlayOpacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={Math.round(OVERLAY_RANGE.min * 100)}
          max={Math.round(OVERLAY_RANGE.max * 100)}
          step={5}
          value={Math.round(overlayOpacity * 100)}
          onChange={(event) => setOverlayOpacity(Number(event.target.value) / 100)}
          className="w-full accent-[var(--accent)]"
        />
        <span className="text-xs text-muted">
          Приглушает фон, чтобы текст и карточки оставались читаемыми
        </span>
      </label>

      <label className="flex flex-col gap-2">
        <span className="flex items-center justify-between text-sm font-medium text-ink">
          Скорость анимации
          <span className="font-mono text-xs text-muted">{Math.round(speed * 100)}%</span>
        </span>
        <input
          type="range"
          min={Math.round(SPEED_RANGE.min * 100)}
          max={Math.round(SPEED_RANGE.max * 100)}
          step={25}
          value={Math.round(speed * 100)}
          onChange={(event) => setSpeed(Number(event.target.value) / 100)}
          className="w-full accent-[var(--accent)]"
        />
      </label>

      <p className="text-xs text-muted">
        При системной настройке «уменьшить движение» фон рисуется статичным кадром, а в фоновой
        вкладке анимация останавливается — это экономит заряд батареи.
      </p>
    </Card>
  );
}
