import { beforeEach, describe, expect, it } from 'vitest';
import {
  NOTIFICATIONS_STORAGE_KEY,
  loadNotificationsEnabled,
  saveNotificationsEnabled,
} from './notificationSettings';

describe('notificationSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('по умолчанию уведомления выключены', () => {
    expect(loadNotificationsEnabled()).toBe(false);
  });

  it('сохраняет и читает согласие', () => {
    saveNotificationsEnabled(true);
    expect(loadNotificationsEnabled()).toBe(true);
    expect(window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)).toBe('true');

    saveNotificationsEnabled(false);
    expect(loadNotificationsEnabled()).toBe(false);
  });

  it('битое значение читается как «выключено»', () => {
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, 'не json');
    expect(loadNotificationsEnabled()).toBe(false);

    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, '{"enabled":true}');
    expect(loadNotificationsEnabled()).toBe(false);
  });
});
