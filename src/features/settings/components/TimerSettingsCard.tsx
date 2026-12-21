import { useState, type ChangeEvent } from 'react';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { DEFAULT_TIMER_SETTINGS, type TimerSettings } from '@/features/timer/lib/timerEngine';
import { Button, Card } from '@/shared/ui';

type NumericSetting =
  'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesUntilLongBreak';

const NUMERIC_FIELDS: Array<{
  key: NumericSetting;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'focusMinutes', label: 'Фокус, минут', min: 1, max: 180 },
  { key: 'shortBreakMinutes', label: 'Короткий перерыв, минут', min: 1, max: 180 },
  { key: 'longBreakMinutes', label: 'Длинный перерыв, минут', min: 1, max: 180 },
  { key: 'cyclesUntilLongBreak', label: 'Циклов до длинного перерыва', min: 1, max: 24 },
];

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}

/**
 * Черновик живёт в локальном состоянии, пока поле в фокусе: стирать и дописывать цифры можно
 * свободно, а в store уходит каждое осмысленное значение (нормализация зажмёт его в диапазон).
 * После потери фокуса показывается значение из store — уже нормализованное.
 */
function NumberField({ label, value, min, max, onCommit }: NumberFieldProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const raw = event.target.value.trim();

    setDraft(raw);

    const parsed = Number(raw);

    if (raw !== '' && Number.isFinite(parsed)) {
      onCommit(parsed);
    }
  };

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={1}
        value={focused ? draft : String(value)}
        onFocus={() => {
          setDraft(String(value));
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={handleChange}
        className="h-10 w-full rounded-xl border border-line bg-surface-solid px-3 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      />
    </label>
  );
}

export function TimerSettingsCard() {
  const settings = useTimerStore((state) => state.settings);
  const updateSettings = useTimerStore((state) => state.updateSettings);

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">Таймер</h2>
          <p className="text-xs text-muted">Длительность фаз и порядок циклов</p>
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => updateSettings({ ...DEFAULT_TIMER_SETTINGS })}
        >
          По умолчанию
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {NUMERIC_FIELDS.map((field) => (
          <NumberField
            key={field.key}
            label={field.label}
            value={settings[field.key]}
            min={field.min}
            max={field.max}
            onCommit={(value) => updateSettings({ [field.key]: value } as Partial<TimerSettings>)}
          />
        ))}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={settings.autoStartNextPhase}
          onChange={(event) => updateSettings({ autoStartNextPhase: event.target.checked })}
          className="h-4 w-4 accent-[var(--accent)]"
        />
        Автоматически начинать следующую фазу
      </label>

      <p className="text-xs leading-relaxed text-muted">
        Изменения применяются сразу: остаток фазы в покое и на паузе пересчитывается, а идущая фаза
        завершается с прежней длительностью. Значения хранятся в браузере и переживают перезагрузку
        страницы.
      </p>
    </Card>
  );
}
