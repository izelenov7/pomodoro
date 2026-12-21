import type { NoteRecord, TaskRecord } from '@/shared/db/database';
import { isValidDayKey, toDayKey } from '@/shared/lib/day';
import {
  loadTimerSettings,
  normalizeTimerSettings,
  saveTimerSettings,
} from '@/features/timer/lib/settingsStorage';
import type { TimerSettings } from '@/features/timer/lib/timerEngine';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { listAllTasks, normalizeTitle, replaceAllTasks } from '@/features/tasks/lib/taskStorage';
import { loadActiveTaskId, saveActiveTaskId } from '@/features/tasks/lib/activeTaskStorage';
import { useTasksStore } from '@/features/tasks/store/tasksStore';
import { listNotes, replaceAllNotes } from '@/features/notes/lib/noteStorage';
import { useNotesStore } from '@/features/notes/store/notesStore';
import {
  loadBackgroundSettings,
  normalizeBackgroundSettings,
  saveBackgroundSettings,
  type BackgroundSettings,
} from '@/features/background/lib/backgroundSettings';
import { DEFAULT_THEME, normalizeThemeId, type ThemeId } from '@/features/background/lib/themes';
import { loadThemeId, saveThemeId } from '@/features/background/lib/themeStorage';
import { useBackgroundStore } from '@/features/background/store/backgroundStore';
import {
  loadSoundSettings,
  normalizeSoundSettings,
  saveSoundSettings,
  type SoundSettings,
} from './soundSettings';
import { useSoundStore } from '../store/soundStore';

export const BACKUP_APP = 'pomodoro';
export const BACKUP_VERSION = 1;

/** Ошибка с текстом, который можно показать пользователю как есть */
export class BackupError extends Error {}

export interface BackupSettings {
  timer: TimerSettings;
  sound: SoundSettings;
  background: BackgroundSettings;
  theme: ThemeId;
}

export interface BackupFile {
  app: string;
  version: number;
  exportedAt: number;
  settings: BackupSettings;
  tasks: TaskRecord[];
  notes: NoteRecord[];
  activeTaskId: number | null;
}

export interface ImportSummary {
  tasks: number;
  notes: number;
}

export async function buildBackup(): Promise<BackupFile> {
  const [tasks, notes] = await Promise.all([listAllTasks(), listNotes()]);

  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    settings: {
      timer: loadTimerSettings(),
      sound: loadSoundSettings(),
      background: loadBackgroundSettings(),
      theme: loadThemeId(),
    },
    tasks,
    notes,
    activeTaskId: loadActiveTaskId(),
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function positiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

function nonNegative(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : null;
}

function normalizeTaskRecord(input: unknown, index: number): TaskRecord {
  const label = `Задача №${index + 1}`;

  if (!isRecord(input)) {
    throw new BackupError(`${label}: ожидался объект`);
  }

  const id = positiveInt(input.id);

  if (id === null) {
    throw new BackupError(`${label}: неверный идентификатор`);
  }

  if (typeof input.title !== 'string') {
    throw new BackupError(`${label}: название должно быть строкой`);
  }

  const title = normalizeTitle(input.title);

  if (title.length === 0) {
    throw new BackupError(`${label}: пустое название`);
  }

  if (typeof input.done !== 'boolean') {
    throw new BackupError(`${label}: признак выполнения должен быть логическим`);
  }

  if (typeof input.day !== 'string' || !isValidDayKey(input.day)) {
    throw new BackupError(`${label}: неверный день`);
  }

  const order = nonNegative(input.order);

  if (order === null) {
    throw new BackupError(`${label}: неверный порядок`);
  }

  const createdAt = nonNegative(input.createdAt);

  if (createdAt === null) {
    throw new BackupError(`${label}: неверная дата создания`);
  }

  const completedAt =
    input.completedAt === null
      ? null
      : input.completedAt === undefined
        ? null
        : nonNegative(input.completedAt);

  if (input.completedAt != null && completedAt === null) {
    throw new BackupError(`${label}: неверная дата выполнения`);
  }

  const focusCount = nonNegative(input.focusCount) ?? 0;

  return {
    id,
    title,
    done: input.done,
    day: input.day,
    order,
    createdAt,
    completedAt,
    focusCount,
  };
}

function normalizeNoteRecord(input: unknown, index: number): NoteRecord {
  const label = `Заметка №${index + 1}`;

  if (!isRecord(input)) {
    throw new BackupError(`${label}: ожидался объект`);
  }

  const id = positiveInt(input.id);

  if (id === null) {
    throw new BackupError(`${label}: неверный идентификатор`);
  }

  if (typeof input.title !== 'string' || typeof input.body !== 'string') {
    throw new BackupError(`${label}: заголовок и текст должны быть строками`);
  }

  const createdAt = nonNegative(input.createdAt);
  const updatedAt = nonNegative(input.updatedAt);

  if (createdAt === null || updatedAt === null) {
    throw new BackupError(`${label}: неверные даты`);
  }

  return { id, title: input.title, body: input.body, createdAt, updatedAt };
}

/**
 * Настройки нормализуются мягко (битое заменяется дефолтом — это не критичные данные),
 * а задачи и заметки валидируются строго: полная замена не должна молча потерять
 * или исказить записи пользователя.
 */
export function parseBackup(text: string): BackupFile {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError('Файл не является корректным JSON');
  }

  if (!isRecord(parsed)) {
    throw new BackupError('Файл не похож на резервную копию Помодоро');
  }

  if (parsed.app !== BACKUP_APP) {
    throw new BackupError('Файл не похож на резервную копию Помодоро');
  }

  if (parsed.version !== BACKUP_VERSION) {
    throw new BackupError(
      `Копия версии ${String(parsed.version)} не поддерживается, ожидается версия ${BACKUP_VERSION}`,
    );
  }

  if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.notes)) {
    throw new BackupError('В файле нет списка задач или заметок');
  }

  const settings = isRecord(parsed.settings) ? parsed.settings : {};
  const tasks = parsed.tasks.map(normalizeTaskRecord);
  const notes = parsed.notes.map(normalizeNoteRecord);

  const activeTaskId = positiveInt(parsed.activeTaskId);

  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: nonNegative(parsed.exportedAt) ?? Date.now(),
    settings: {
      timer: normalizeTimerSettings(settings.timer),
      sound: normalizeSoundSettings(settings.sound),
      background: normalizeBackgroundSettings(settings.background),
      theme: normalizeThemeId(settings.theme, DEFAULT_THEME),
    },
    tasks,
    notes,
    // Указатель имеет смысл только если задача есть в файле — иначе после замены он повиснет
    activeTaskId:
      activeTaskId !== null && tasks.some((task) => task.id === activeTaskId) ? activeTaskId : null,
  };
}

/** Полная замена: данные в IndexedDB, настройки в localStorage и живые сторы приводятся к файлу */
export async function applyBackup(backup: BackupFile): Promise<ImportSummary> {
  await replaceAllTasks(backup.tasks);
  await replaceAllNotes(backup.notes);

  saveTimerSettings(backup.settings.timer);
  saveSoundSettings(backup.settings.sound);
  saveBackgroundSettings(backup.settings.background);
  saveThemeId(backup.settings.theme);
  saveActiveTaskId(backup.activeTaskId);

  useTimerStore.getState().updateSettings({ ...backup.settings.timer });
  useSoundStore.getState().replaceAll(backup.settings.sound);
  useBackgroundStore.getState().replaceAll(backup.settings.background, backup.settings.theme);

  // Плашки «Отменить» до импорта относятся к уже удалённым данным — сбрасываем их
  useTasksStore.getState().discardRemoved();
  useNotesStore.getState().discardRemoved();

  await useTasksStore.getState().load();
  await useTasksStore.getState().setActive(backup.activeTaskId);
  await useNotesStore.getState().load();

  return { tasks: backup.tasks.length, notes: backup.notes.length };
}

export function backupFileName(exportedAt: number): string {
  return `pomodoro-${toDayKey(new Date(exportedAt))}.json`;
}

export function downloadBackup(text: string, fileName: string): void {
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch {
    throw new BackupError('Браузер не позволил сохранить файл');
  }
}
