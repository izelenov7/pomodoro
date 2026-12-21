import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isNotificationSupported,
  notificationPermission,
  requestNotificationPermission,
  showPhaseNotification,
} from './notifications';

interface Captured {
  title: string;
  options: NotificationOptions;
}

function stubNotification(
  permission: NotificationPermission,
  requestResult?: NotificationPermission,
) {
  const instances: Captured[] = [];

  class FakeNotification {
    static permission = permission;
    static requestPermission = vi.fn(async () => requestResult ?? permission);

    constructor(
      public title: string,
      public options: NotificationOptions = {},
    ) {
      instances.push({ title, options });
    }
  }

  Object.defineProperty(window, 'Notification', {
    value: FakeNotification,
    configurable: true,
    writable: true,
  });

  return { instances, FakeNotification };
}

describe('notifications', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'Notification');
  });

  it('без Notification API всё тихо отключено', () => {
    expect(isNotificationSupported()).toBe(false);
    expect(notificationPermission()).toBe('unsupported');
    expect(() => showPhaseNotification('focus', 'shortBreak')).not.toThrow();
  });

  it('при разрешении показывает фазу и следующую фазу одним тегом', () => {
    const { instances } = stubNotification('granted');

    showPhaseNotification('focus', 'shortBreak');

    expect(instances).toHaveLength(1);
    expect(instances[0]?.title).toBe('Фокус завершён');
    expect(instances[0]?.options.body).toBe('Следующая фаза: короткий перерыв');
    expect(instances[0]?.options.tag).toBe('pomodoro-phase');
    expect(String(instances[0]?.options.icon)).toContain('icons/pwa-192x192.png');

    showPhaseNotification('longBreak', 'focus');
    expect(instances[1]?.title).toBe('Длинный перерыв завершён');
    expect(instances[1]?.options.body).toBe('Следующая фаза: фокус');
  });

  it('без разрешения уведомлений нет', () => {
    const pending = stubNotification('default');
    showPhaseNotification('focus', 'shortBreak');
    expect(pending.instances).toHaveLength(0);

    const denied = stubNotification('denied');
    showPhaseNotification('focus', 'shortBreak');
    expect(denied.instances).toHaveLength(0);
  });

  it('запрос разрешения возвращает ответ браузера, а при отказе конструктора — текущее', async () => {
    const { FakeNotification } = stubNotification('default', 'granted');
    expect(await requestNotificationPermission()).toBe('granted');
    expect(FakeNotification.requestPermission).toHaveBeenCalled();

    vi.mocked(FakeNotification.requestPermission).mockRejectedValueOnce(new Error('нет'));
    expect(await requestNotificationPermission()).toBe('default');
  });
});
