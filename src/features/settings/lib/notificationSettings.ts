export const NOTIFICATIONS_STORAGE_KEY = 'pomodoro:notifications';

/** Флаг согласия пользователя: разрешение браузера отдельно живёт в Notification.permission */
export function loadNotificationsEnabled(): boolean {
  try {
    return JSON.parse(window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY) ?? 'false') === true;
  } catch {
    return false;
  }
}

export function saveNotificationsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(enabled));
  } catch {
    // Хранилище недоступно — согласие запомнится только до перезагрузки
  }
}
