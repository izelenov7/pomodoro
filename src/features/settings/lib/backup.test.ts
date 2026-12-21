import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { toDayKey } from '@/shared/lib/day';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { TIMER_SETTINGS_STORAGE_KEY } from '@/features/timer/lib/settingsStorage';
import { useTasksStore } from '@/features/tasks/store/tasksStore';
import { saveActiveTaskId } from '@/features/tasks/lib/activeTaskStorage';
import { useNotesStore } from '@/features/notes/store/notesStore';
import { useBackgroundStore } from '@/features/background/store/backgroundStore';
import { THEME_STORAGE_KEY } from '@/features/background/lib/themeStorage';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  loadBackgroundSettings,
} from '@/features/background/lib/backgroundSettings';
import { useSoundStore } from '../store/soundStore';
import { SOUND_SETTINGS_STORAGE_KEY } from './soundSettings';
import { applyBackup, backupFileName, buildBackup, parseBackup, serializeBackup } from './backup';

const t0 = new Date('2026-12-21T10:00:00Z').getTime();
const today = toDayKey();

function validTask(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 7,
    title: 'Задача из копии',
    done: false,
    day: today,
    order: 1,
    createdAt: t0,
    completedAt: null,
    focusCount: 2,
    ...patch,
  };
}

function rawBackup(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    app: 'pomodoro',
    version: 1,
    exportedAt: t0,
    settings: {},
    tasks: [validTask()],
    notes: [{ id: 3, title: 'Заметка', body: 'Текст', createdAt: t0, updatedAt: t0 }],
    activeTaskId: null,
    ...patch,
  };
}

describe('backup', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.tasks.clear();
    await db.notes.clear();

    useTimerStore.getState().updateSettings({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesUntilLongBreak: 4,
      autoStartNextPhase: true,
    });
    useTimerStore.getState().reset();
    useSoundStore.setState({
      enabled: true,
      volume: 0.7,
      focusEndSound: 'chime',
      breakEndSound: 'harp',
    });
    useNotesStore.setState({ removed: [] });
    useTasksStore.setState({ removed: [] });
  });

  describe('buildBackup', () => {
    it('собирает настройки, задачи, заметки и указатель активной задачи', async () => {
      await db.tasks.add({
        title: 'Сегодняшняя',
        done: false,
        day: today,
        order: 1,
        createdAt: t0,
        completedAt: null,
        focusCount: 1,
      });
      await db.notes.add({ title: 'Моя заметка', body: 'Тело', createdAt: t0, updatedAt: t0 });
      window.localStorage.setItem(THEME_STORAGE_KEY, 'forest');
      saveActiveTaskId(1);

      const backup = await buildBackup();

      expect(backup.app).toBe('pomodoro');
      expect(backup.version).toBe(1);
      expect(backup.settings.theme).toBe('forest');
      expect(backup.settings.timer.focusMinutes).toBe(25);
      expect(backup.tasks).toHaveLength(1);
      expect(backup.tasks[0]?.title).toBe('Сегодняшняя');
      expect(backup.notes).toHaveLength(1);
      expect(backup.notes[0]?.title).toBe('Моя заметка');
      expect(backup.activeTaskId).toBe(1);
    });

    it('сериализация и обратный разбор сохраняют данные', async () => {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'sunset');
      const backup = await buildBackup();
      const parsed = parseBackup(serializeBackup(backup));

      expect(parsed).toEqual(backup);
    });
  });

  describe('parseBackup', () => {
    it('отклоняет не-JSON, чужой файл и неподдерживаемую версию', () => {
      expect(() => parseBackup('мусор')).toThrow('Файл не является корректным JSON');
      expect(() => parseBackup('{}')).toThrow('Файл не похож на резервную копию Помодоро');
      expect(() => parseBackup(JSON.stringify(rawBackup({ app: 'other' })))).toThrow(
        'Файл не похож на резервную копию Помодоро',
      );
      expect(() => parseBackup(JSON.stringify(rawBackup({ version: 99 })))).toThrow(
        'Копия версии 99 не поддерживается',
      );
      expect(() => parseBackup(JSON.stringify(rawBackup({ tasks: 'нет' })))).toThrow(
        'В файле нет списка задач или заметок',
      );
    });

    it('строго валидирует задачи и заметки', () => {
      expect(() =>
        parseBackup(JSON.stringify(rawBackup({ tasks: [validTask({ title: '  ' })] }))),
      ).toThrow('Задача №1: пустое название');
      expect(() =>
        parseBackup(JSON.stringify(rawBackup({ tasks: [validTask({ day: 'today' })] }))),
      ).toThrow('Задача №1: неверный день');
      expect(() =>
        parseBackup(JSON.stringify(rawBackup({ tasks: [validTask({ id: 'семь' })] }))),
      ).toThrow('Задача №1: неверный идентификатор');
      expect(() =>
        parseBackup(
          JSON.stringify(
            rawBackup({ notes: [{ id: 1, title: 'Без тела', createdAt: t0, updatedAt: t0 }] }),
          ),
        ),
      ).toThrow('Заметка №1: заголовок и текст должны быть строками');
    });

    it('настройки нормализуются мягко: битое заменяется дефолтом', () => {
      const parsed = parseBackup(
        JSON.stringify(
          rawBackup({
            settings: { timer: { focusMinutes: 'много' }, theme: 'не тема', sound: { volume: 5 } },
          }),
        ),
      );

      expect(parsed.settings.timer.focusMinutes).toBe(25);
      expect(parsed.settings.theme).toBe('daylight');
      expect(parsed.settings.sound.volume).toBe(1);
    });

    it('activeTaskId сохраняется только если задача есть в файле', () => {
      const withTask = parseBackup(JSON.stringify(rawBackup({ activeTaskId: 7 })));
      expect(withTask.activeTaskId).toBe(7);

      const dangling = parseBackup(JSON.stringify(rawBackup({ activeTaskId: 999 })));
      expect(dangling.activeTaskId).toBeNull();
    });
  });

  describe('applyBackup', () => {
    it('полностью заменяет данные и применяет настройки к живым сторам', async () => {
      await db.tasks.add({
        title: 'Старая задача',
        done: false,
        day: today,
        order: 1,
        createdAt: t0,
        completedAt: null,
        focusCount: 0,
      });
      await db.notes.add({ title: 'Старая заметка', body: '', createdAt: t0, updatedAt: t0 });

      const backup = parseBackup(
        JSON.stringify(
          rawBackup({
            settings: {
              timer: { focusMinutes: 50, cyclesUntilLongBreak: 3 },
              sound: { volume: 0.3 },
              background: { overlayOpacity: 0.5 },
              theme: 'night',
            },
            activeTaskId: 7,
          }),
        ),
      );

      const summary = await applyBackup(backup);

      expect(summary).toEqual({ tasks: 1, notes: 1 });

      const tasks = await db.tasks.toArray();
      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toMatchObject({ id: 7, title: 'Задача из копии', focusCount: 2 });

      const notes = await db.notes.toArray();
      expect(notes).toHaveLength(1);
      expect(notes[0]).toMatchObject({ id: 3, title: 'Заметка' });

      expect(
        JSON.parse(window.localStorage.getItem(TIMER_SETTINGS_STORAGE_KEY) ?? '{}').focusMinutes,
      ).toBe(50);
      expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('night');
      expect(
        JSON.parse(window.localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? '{}').volume,
      ).toBe(0.3);
      expect(
        JSON.parse(window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY) ?? '{}')
          .overlayOpacity,
      ).toBe(0.5);

      expect(useTimerStore.getState().settings.focusMinutes).toBe(50);
      expect(useTimerStore.getState().settings.cyclesUntilLongBreak).toBe(3);
      expect(useSoundStore.getState().volume).toBe(0.3);
      expect(useBackgroundStore.getState().themeId).toBe('night');
      expect(useBackgroundStore.getState().overlayOpacity).toBe(0.5);
      expect(loadBackgroundSettings().overlayOpacity).toBe(0.5);

      const tasksState = useTasksStore.getState();
      expect(tasksState.items.map((task) => task.title)).toEqual(['Задача из копии']);
      expect(tasksState.activeTaskId).toBe(7);
      expect(useNotesStore.getState().items.map((note) => note.title)).toEqual(['Заметка']);
    });

    it('сбрасывает плашки «Отменить», оставшиеся до импорта', async () => {
      useTasksStore.setState({
        removed: [
          {
            id: 100,
            title: 'Удалённая',
            done: false,
            day: today,
            order: 1,
            createdAt: t0,
            completedAt: null,
            focusCount: 0,
          },
        ],
      });

      await applyBackup(parseBackup(JSON.stringify(rawBackup())));

      expect(useTasksStore.getState().removed).toEqual([]);
    });
  });

  describe('backupFileName', () => {
    it('имя файла содержит локальную дату экспорта', () => {
      expect(backupFileName(new Date(2026, 4, 3, 12).getTime())).toBe('pomodoro-2026-05-03.json');
    });
  });
});
