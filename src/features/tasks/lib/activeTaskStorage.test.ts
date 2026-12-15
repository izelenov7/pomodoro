import { beforeEach, describe, expect, it } from 'vitest';
import { ACTIVE_TASK_STORAGE_KEY, loadActiveTaskId, saveActiveTaskId } from './activeTaskStorage';

describe('activeTaskStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('без сохранённого значения возвращает null', () => {
    expect(loadActiveTaskId()).toBeNull();
  });

  it('сохраняет и читает идентификатор', () => {
    saveActiveTaskId(42);

    expect(window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)).toBe('42');
    expect(loadActiveTaskId()).toBe(42);
  });

  it('null удаляет запись из хранилища', () => {
    saveActiveTaskId(42);
    saveActiveTaskId(null);

    expect(window.localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)).toBeNull();
    expect(loadActiveTaskId()).toBeNull();
  });

  it('отбрасывает некорректные значения', () => {
    for (const value of ['abc', '-3', '2.5', '0', '']) {
      window.localStorage.setItem(ACTIVE_TASK_STORAGE_KEY, value);

      expect(loadActiveTaskId()).toBeNull();
    }
  });
});
