import { create } from 'zustand';
import {
  createInitialTimerState,
  pauseState,
  resetState,
  skipState,
  startState,
  tickState,
  applySettings,
  type TimerSettings,
  type TimerState,
  type TimerTransition,
} from '../lib/timerEngine';
import { emitTimerEvents } from '../lib/timerEvents';
import {
  loadTimerSettings,
  normalizeTimerSettings,
  saveTimerSettings,
} from '../lib/settingsStorage';

type Transition = (state: TimerState, settings: TimerSettings, now: number) => TimerTransition;

export interface TimerStore extends TimerState {
  settings: TimerSettings;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skip: () => void;
  tick: (now: number) => void;
  updateSettings: (patch: Partial<TimerSettings>) => void;
}

function pickTimerState(state: TimerState): TimerState {
  return {
    status: state.status,
    phase: state.phase,
    endsAt: state.endsAt,
    remainingMs: state.remainingMs,
    completedFocusCycles: state.completedFocusCycles,
    completedFocusTotal: state.completedFocusTotal,
    nowMs: state.nowMs,
  };
}

const initialSettings = loadTimerSettings();

export const useTimerStore = create<TimerStore>((set, get) => {
  const transition = (fn: Transition, now: number = Date.now()): void => {
    const current = get();
    const result = fn(current, current.settings, now);

    set(pickTimerState(result.state));
    emitTimerEvents(result.events);
  };

  return {
    ...createInitialTimerState(initialSettings, Date.now()),
    settings: initialSettings,
    start: () => transition(startState),
    pause: () => transition(pauseState),
    resume: () => transition(startState),
    reset: () => transition(resetState),
    skip: () => transition(skipState),
    tick: (now) => transition(tickState, now),
    updateSettings: (patch) => {
      const settings = normalizeTimerSettings({ ...get().settings, ...patch });

      saveTimerSettings(settings);
      set((state) => ({ ...applySettings(state, settings), settings }));
    },
  };
});
