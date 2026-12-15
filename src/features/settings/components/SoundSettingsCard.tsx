import { isAudioSupported } from '@/shared/audio/audioEngine';
import { SOUND_IDS, SOUND_RECIPES, type SoundId } from '@/shared/audio/sounds';
import { cn } from '@/shared/lib/utils';
import { Button, Card } from '@/shared/ui';
import { useSoundStore } from '../store/soundStore';

interface SoundPickerProps {
  label: string;
  value: SoundId;
  onSelect: (sound: SoundId) => void;
  onPreview: (sound: SoundId) => void;
}

function SoundPicker({ label, value, onSelect, onPreview }: SoundPickerProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-sm font-medium text-ink">{label}</span>

      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {SOUND_IDS.map((id) => {
          const selected = id === value;

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(id)}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-sm transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                selected
                  ? 'border-accent bg-accent text-accent-contrast shadow-sm'
                  : 'border-line bg-surface-solid text-muted hover:text-ink',
              )}
            >
              {SOUND_RECIPES[id].label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-xs leading-relaxed text-muted">
          {SOUND_RECIPES[value].description}
        </p>
        <Button size="sm" variant="secondary" onClick={() => onPreview(value)}>
          Прослушать
        </Button>
      </div>
    </div>
  );
}

export function SoundSettingsCard() {
  const enabled = useSoundStore((state) => state.enabled);
  const volume = useSoundStore((state) => state.volume);
  const focusEndSound = useSoundStore((state) => state.focusEndSound);
  const breakEndSound = useSoundStore((state) => state.breakEndSound);
  const setEnabled = useSoundStore((state) => state.setEnabled);
  const setVolume = useSoundStore((state) => state.setVolume);
  const setFocusEndSound = useSoundStore((state) => state.setFocusEndSound);
  const setBreakEndSound = useSoundStore((state) => state.setBreakEndSound);
  const preview = useSoundStore((state) => state.preview);
  const supported = isAudioSupported();

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">Звук</h2>
          <p className="text-xs text-muted">
            Сигналы синтезируются в браузере, аудиофайлы не загружаются
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Звуковые уведомления
        </label>
      </div>

      {supported ? null : (
        <p className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-muted">
          Браузер не поддерживает Web Audio API — звук недоступен, остальное работает как обычно.
        </p>
      )}

      <label className="flex flex-col gap-2">
        <span className="flex items-center justify-between text-sm font-medium text-ink">
          Громкость
          <span className="font-mono text-xs text-muted">{Math.round(volume * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(volume * 100)}
          onChange={(event) => setVolume(Number(event.target.value) / 100)}
          className="w-full accent-[var(--accent)]"
        />
      </label>

      <div className="flex flex-col gap-5 border-t border-line pt-5">
        <SoundPicker
          label="Сигнал окончания фокуса"
          value={focusEndSound}
          onSelect={setFocusEndSound}
          onPreview={preview}
        />
        <SoundPicker
          label="Сигнал окончания перерыва"
          value={breakEndSound}
          onSelect={setBreakEndSound}
          onPreview={preview}
        />
      </div>

      <p className="text-xs text-muted">
        Флажок влияет только на автоматический сигнал в конце фазы: кнопки «Прослушать» работают
        всегда.
      </p>
    </Card>
  );
}
