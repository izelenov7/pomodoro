import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_TIMER_SETTINGS } from './timerEngine';
import {
  TIMER_SETTINGS_STORAGE_KEY,
  loadTimerSettings,
  normalizeTimerSettings,
  saveTimerSettings,
} from './settingsStorage';

describe('normalizeTimerSettings', () => {
  it('подставляет дефолты вместо отсутствующих и битых значений', () => {
    expect(normalizeTimerSettings(null)).toEqual(DEFAULT_TIMER_SETTINGS);
    expect(normalizeTimerSettings('строка')).toEqual(DEFAULT_TIMER_SETTINGS);
    expect(normalizeTimerSettings({ focusMinutes: 'двадцать' })).toEqual(DEFAULT_TIMER_SETTINGS);
    expect(normalizeTimerSettings({ autoStartNextPhase: 'yes' }).autoStartNextPhase).toBe(true);
  });

  it('зажимает числа в допустимый диапазон', () => {
    expect(normalizeTimerSettings({ focusMinutes: 1000 }).focusMinutes).toBe(180);
    expect(normalizeTimerSettings({ focusMinutes: 0 }).focusMinutes).toBe(0.05);
    expect(normalizeTimerSettings({ shortBreakMinutes: -3 }).shortBreakMinutes).toBe(0.05);
    expect(normalizeTimerSettings({ cyclesUntilLongBreak: 0 }).cyclesUntilLongBreak).toBe(1);
    expect(normalizeTimerSettings({ cyclesUntilLongBreak: 99 }).cyclesUntilLongBreak).toBe(24);
  });

  it('отбрасывает NaN и Infinity', () => {
    expect(normalizeTimerSettings({ longBreakMinutes: Number.NaN }).longBreakMinutes).toBe(15);
    expect(normalizeTimerSettings({ longBreakMinutes: Infinity }).longBreakMinutes).toBe(15);
  });

  it('сохраняет корректные значения, включая дробные минуты', () => {
    const normalized = normalizeTimerSettings({
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 30,
      cyclesUntilLongBreak: 3,
      autoStartNextPhase: false,
    });

    expect(normalized).toEqual({
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 30,
      cyclesUntilLongBreak: 3,
      autoStartNextPhase: false,
    });
    expect(normalizeTimerSettings({ focusMinutes: 0.1 }).focusMinutes).toBe(0.1);
  });
});

describe('loadTimerSettings / saveTimerSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('без сохранённых данных возвращает дефолты', () => {
    expect(loadTimerSettings()).toEqual(DEFAULT_TIMER_SETTINGS);
  });

  it('сохраняет и читает настройки целиком', () => {
    const settings = { ...DEFAULT_TIMER_SETTINGS, focusMinutes: 45, cyclesUntilLongBreak: 2 };

    saveTimerSettings(settings);

    expect(loadTimerSettings()).toEqual(settings);
    expect(JSON.parse(window.localStorage.getItem(TIMER_SETTINGS_STORAGE_KEY) ?? '{}')).toEqual(
      settings,
    );
  });

  it('на повреждённом JSON отдаёт дефолты', () => {
    window.localStorage.setItem(TIMER_SETTINGS_STORAGE_KEY, '{не json');

    expect(loadTimerSettings()).toEqual(DEFAULT_TIMER_SETTINGS);
  });

  it('нормализует частично заполненные сохранённые данные', () => {
    window.localStorage.setItem(TIMER_SETTINGS_STORAGE_KEY, JSON.stringify({ focusMinutes: 999 }));

    const loaded = loadTimerSettings();

    expect(loaded.focusMinutes).toBe(180);
    expect(loaded.shortBreakMinutes).toBe(DEFAULT_TIMER_SETTINGS.shortBreakMinutes);
  });
});
