import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emitTimerEvents } from '@/features/timer/lib/timerEvents';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { saveNotificationsEnabled } from '../lib/notificationSettings';
import { usePhaseNotifications } from './usePhaseNotifications';

interface Captured {
  title: string;
  options: NotificationOptions;
}

function stubNotification(permission: NotificationPermission) {
  const instances: Captured[] = [];

  class FakeNotification {
    static permission = permission;
    static requestPermission = vi.fn(async () => permission);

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

  return instances;
}

describe('usePhaseNotifications', () => {
  afterEach(() => {
    window.localStorage.clear();
    Reflect.deleteProperty(window, 'Notification');
  });

  it('при согласии и разрешении шлёт уведомление о завершении фазы', () => {
    const instances = stubNotification('granted');
    saveNotificationsEnabled(true);
    useTimerStore.setState({ phase: 'shortBreak' });

    renderHook(() => usePhaseNotifications());

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'focus', at: Date.now() }]);
    });

    expect(instances).toHaveLength(1);
    expect(instances[0]?.title).toBe('Фокус завершён');
    expect(instances[0]?.options.body).toBe('Следующая фаза: короткий перерыв');
  });

  it('без согласия пользователя уведомлений нет', () => {
    const instances = stubNotification('granted');
    saveNotificationsEnabled(false);

    renderHook(() => usePhaseNotifications());

    act(() => {
      emitTimerEvents([{ type: 'phaseCompleted', phase: 'focus', at: Date.now() }]);
    });

    expect(instances).toHaveLength(0);
  });

  it('пропуск фазы уведомления не вызывает', () => {
    const instances = stubNotification('granted');
    saveNotificationsEnabled(true);

    renderHook(() => usePhaseNotifications());

    act(() => {
      emitTimerEvents([
        { type: 'phaseSkipped', from: 'focus', to: 'shortBreak', at: Date.now() },
        { type: 'phaseStarted', phase: 'shortBreak', at: Date.now() },
      ]);
    });

    expect(instances).toHaveLength(0);
  });
});
