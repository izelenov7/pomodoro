import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadNotificationsEnabled } from '../lib/notificationSettings';
import { NotificationsSettingsCard } from './NotificationsSettingsCard';

function stubNotification(
  permission: NotificationPermission,
  requestResult?: NotificationPermission,
) {
  class FakeNotification {
    static permission = permission;
    static requestPermission = vi.fn(async () => requestResult ?? permission);
  }

  Object.defineProperty(window, 'Notification', {
    value: FakeNotification,
    configurable: true,
    writable: true,
  });

  return FakeNotification;
}

function checkbox(): HTMLInputElement {
  return screen.getByRole('checkbox', {
    name: 'Уведомления о завершении фазы',
  }) as HTMLInputElement;
}

describe('NotificationsSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'Notification');
  });

  it('без Notification API переключатель выключен и есть подсказка', () => {
    render(<NotificationsSettingsCard />);

    expect(checkbox().disabled).toBe(true);
    expect(screen.getByText(/не поддерживает Notification API/)).toBeTruthy();
  });

  it('включение запрашивает разрешение и запоминает согласие', async () => {
    const user = userEvent.setup();
    const Fake = stubNotification('default', 'granted');

    render(<NotificationsSettingsCard />);
    await user.click(checkbox());

    expect(Fake.requestPermission).toHaveBeenCalled();
    expect(checkbox().checked).toBe(true);
    expect(loadNotificationsEnabled()).toBe(true);
  });

  it('отказ браузера не включает переключатель', async () => {
    const user = userEvent.setup();
    stubNotification('default', 'denied');

    render(<NotificationsSettingsCard />);
    await user.click(checkbox());

    expect(checkbox().checked).toBe(false);
    expect(loadNotificationsEnabled()).toBe(false);
  });

  it('при запрещённых уведомлениях показывает подсказку и блокирует переключатель', () => {
    stubNotification('denied');
    render(<NotificationsSettingsCard />);

    expect(checkbox().disabled).toBe(true);
    expect(screen.getByText(/запретил уведомления для этого сайта/)).toBeTruthy();
  });

  it('выключение снимает согласие без запросов к браузеру', async () => {
    const user = userEvent.setup();
    const Fake = stubNotification('granted');
    window.localStorage.setItem('pomodoro:notifications', 'true');

    render(<NotificationsSettingsCard />);
    expect(checkbox().checked).toBe(true);

    await user.click(checkbox());

    expect(checkbox().checked).toBe(false);
    expect(loadNotificationsEnabled()).toBe(false);
    expect(Fake.requestPermission).not.toHaveBeenCalled();
  });
});
