import { useEffect } from 'react';
import { useTimerStore } from '../store/timerStore';

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return target.isContentEditable || TYPING_TAGS.has(target.tagName);
}

function isActivatableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;

  return (
    tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || target.getAttribute('role') === 'tab'
  );
}

/**
 * Горячие клавиши живут на уровне окна, поэтому работают и когда пользователь ушёл в задачи
 * или заметки. Space — старт/пауза, R — сброс, S — пропуск фазы.
 */
export function useTimerHotkeys(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      const { status, start, pause, reset, skip } = useTimerStore.getState();

      switch (event.code) {
        case 'Space': {
          // На кнопке и вкладках пробел оставляем браузеру: иначе сработают и нативный клик, и хоткей
          if (isActivatableTarget(event.target)) {
            return;
          }

          event.preventDefault();
          if (status === 'running') {
            pause();
          } else {
            start();
          }
          return;
        }
        case 'KeyR': {
          event.preventDefault();
          reset();
          return;
        }
        case 'KeyS': {
          event.preventDefault();
          skip();
          return;
        }
        default:
          return;
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
