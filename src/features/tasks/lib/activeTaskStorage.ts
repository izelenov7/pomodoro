export const ACTIVE_TASK_STORAGE_KEY = 'pomodoro:active-task';

/**
 * Активная задача хранится указателем в localStorage, а не флагом в записи: булевы значения
 * в IndexedDB не индексируются, а указатель читается синхронно и переживает перезагрузку.
 */
export function loadActiveTaskId(): number | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY);

    if (raw === null) {
      return null;
    }

    const value = Number(raw);

    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveActiveTaskId(id: number | null): void {
  try {
    if (id === null) {
      window.localStorage.removeItem(ACTIVE_TASK_STORAGE_KEY);

      return;
    }

    window.localStorage.setItem(ACTIVE_TASK_STORAGE_KEY, String(id));
  } catch {
    // Хранилище недоступно — активная задача запомнится только до перезагрузки
  }
}
