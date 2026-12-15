import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY, loadThemeId, saveThemeId } from './themeStorage';
import { DEFAULT_THEME } from './themes';

describe('themeStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('без сохранённого значения возвращает тему по умолчанию', () => {
    expect(loadThemeId()).toBe(DEFAULT_THEME);
  });

  it('сохраняет и читает идентификатор темы', () => {
    saveThemeId('forest');

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('forest');
    expect(loadThemeId()).toBe('forest');
  });

  it('мигрирует старое значение dark в тему «Ночь»', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(loadThemeId()).toBe('night');
  });

  it('мигрирует старое значение light в тему «Ясный день»', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');

    expect(loadThemeId()).toBe('daylight');
  });

  it('неизвестное значение заменяет темой по умолчанию', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'не-тема');

    expect(loadThemeId()).toBe(DEFAULT_THEME);
  });
});
