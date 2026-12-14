import { useEffect, useState, type ChangeEvent } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button, Card } from '@/shared/ui';
import {
  DEFAULT_TIMER_SETTINGS,
  PHASE_LABELS,
  formatClock,
  phaseDurationMs,
  remainingMsOf,
  type TimerEvent,
  type TimerPhase,
  type TimerSettings,
} from './lib/timerEngine';
import { onTimerEvent } from './lib/timerEvents';
import { useTimerStore } from './store/timerStore';

const TURBO_SETTINGS: TimerSettings = {
  focusMinutes: 0.1,
  shortBreakMinutes: 0.05,
  longBreakMinutes: 0.15,
  cyclesUntilLongBreak: 2,
  autoStartNextPhase: true,
};

const PHASE_DOT: Record<TimerPhase, string> = {
  focus: 'bg-phase-focus',
  shortBreak: 'bg-phase-short',
  longBreak: 'bg-phase-long',
};

const EVENT_LABELS: Record<TimerEvent['type'], string> = {
  phaseCompleted: 'фаза завершена',
  phaseStarted: 'фаза началась',
  phaseSkipped: 'фаза пропущена',
};

type NumericSetting =
  'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesUntilLongBreak';

const NUMERIC_FIELDS: Array<{ key: NumericSetting; label: string; step: string }> = [
  { key: 'focusMinutes', label: 'Фокус, мин', step: '0.05' },
  { key: 'shortBreakMinutes', label: 'Короткий, мин', step: '0.05' },
  { key: 'longBreakMinutes', label: 'Длинный, мин', step: '0.05' },
  { key: 'cyclesUntilLongBreak', label: 'Циклов до длинного', step: '1' },
];

function describeEvent(event: TimerEvent): string {
  const time = new Date(event.at).toLocaleTimeString('ru-RU');
  const phase =
    event.type === 'phaseSkipped'
      ? `${PHASE_LABELS[event.from]} -> ${PHASE_LABELS[event.to]}`
      : PHASE_LABELS[event.phase];

  return `${time} · ${EVENT_LABELS[event.type]}: ${phase}`;
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-surface-muted px-3 py-2">
      <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
      <span className="font-mono text-sm text-ink">{value}</span>
    </div>
  );
}

export function TimerDebugPanel() {
  const timer = useTimerStore();
  const [log, setLog] = useState<string[]>([]);

  useEffect(
    () =>
      onTimerEvent((event) => {
        setLog((previous) => [describeEvent(event), ...previous].slice(0, 8));
      }),
    [],
  );

  const remaining = remainingMsOf(timer);
  const total = phaseDurationMs(timer.phase, timer.settings);
  const progress = total > 0 ? 1 - remaining / total : 0;

  const handleNumberChange = (key: NumericSetting) => (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.trim();

    if (raw === '') {
      return;
    }

    const value = Number(raw);

    if (Number.isFinite(value)) {
      timer.updateSettings({ [key]: value } as Partial<TimerSettings>);
    }
  };

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn('h-2.5 w-2.5 rounded-full', PHASE_DOT[timer.phase])}
            aria-hidden="true"
          />
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            {PHASE_LABELS[timer.phase]}
          </h2>
        </div>
        <span className="rounded-full border border-line bg-surface-muted px-3 py-1 text-xs text-muted">
          статус: {timer.status}
        </span>
      </div>

      <div className="flex items-end justify-between gap-4">
        <span className="font-mono text-5xl font-semibold tabular-nums text-ink">
          {formatClock(remaining)}
        </span>
        <span className="font-mono text-xs text-muted">{Math.round(remaining)} ms</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-200 ease-linear"
          style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={timer.status === 'paused' ? timer.resume : timer.start}
          disabled={timer.status === 'running'}
        >
          {timer.status === 'paused' ? 'Продолжить' : 'Старт'}
        </Button>
        <Button variant="secondary" onClick={timer.pause} disabled={timer.status !== 'running'}>
          Пауза
        </Button>
        <Button variant="secondary" onClick={timer.skip}>
          Пропустить фазу
        </Button>
        <Button variant="ghost" onClick={timer.reset}>
          Сброс
        </Button>
        <Button variant="ghost" onClick={() => timer.tick(Date.now())}>
          Тик вручную
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Readout
          label="endsAt"
          value={timer.endsAt ? new Date(timer.endsAt).toLocaleTimeString('ru-RU') : '—'}
        />
        <Readout label="nowMs" value={new Date(timer.nowMs).toLocaleTimeString('ru-RU')} />
        <Readout
          label="Цикл"
          value={`${timer.completedFocusCycles} / ${timer.settings.cyclesUntilLongBreak}`}
        />
        <Readout label="Всего фокусов" value={String(timer.completedFocusTotal)} />
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Настройки (localStorage)</h3>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => timer.updateSettings(TURBO_SETTINGS)}
            >
              Турбо-режим
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => timer.updateSettings({ ...DEFAULT_TIMER_SETTINGS })}
            >
              25 / 5 / 15 / 4
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {NUMERIC_FIELDS.map((field) => (
            <label key={field.key} className="flex flex-col gap-1 text-xs text-muted">
              {field.label}
              <input
                type="number"
                step={field.step}
                value={timer.settings[field.key]}
                onChange={handleNumberChange(field.key)}
                className="h-9 rounded-lg border border-line bg-surface-solid px-2 font-mono text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              />
            </label>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={timer.settings.autoStartNextPhase}
            onChange={(event) => timer.updateSettings({ autoStartNextPhase: event.target.checked })}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Автоматически начинать следующую фазу
        </label>
      </div>

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">Журнал событий</h3>
        {log.length === 0 ? (
          <p className="text-xs text-muted">Событий пока не было</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {log.map((entry, index) => (
              <li key={`${entry}-${index}`} className="font-mono text-xs text-muted">
                {entry}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
