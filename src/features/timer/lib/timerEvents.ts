import type { TimerEvent } from './timerEngine';

type Listener = (event: TimerEvent) => void;

const listeners = new Set<Listener>();

export function onTimerEvent(listener: Listener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function emitTimerEvents(events: TimerEvent[]): void {
  for (const event of events) {
    for (const listener of listeners) {
      listener(event);
    }
  }
}
