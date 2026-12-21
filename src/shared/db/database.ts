import Dexie, { type Table } from 'dexie';

export interface BackgroundImageRecord {
  id?: number;
  name: string;
  blob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

export interface TaskRecord {
  id?: number;
  title: string;
  done: boolean;
  /** День в формате YYYY-MM-DD, к которому относится задача */
  day: string;
  /** Порядок внутри дня */
  order: number;
  createdAt: number;
  completedAt: number | null;
  /** Сколько фокусов завершено, пока задача была активной */
  focusCount: number;
}

export interface NoteRecord {
  id?: number;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * IndexedDB нужен для данных, которые не помещаются в localStorage (изображения) и для коллекций
 * (задачи, заметки). Настройки намеренно остались в localStorage: они мелкие и читаются
 * синхронно до первого кадра. Активная задача хранится там же указателем `pomodoro:active-task`:
 * булевы значения в IndexedDB не индексируются.
 */
class PomodoroDatabase extends Dexie {
  images!: Table<BackgroundImageRecord, number>;
  tasks!: Table<TaskRecord, number>;
  notes!: Table<NoteRecord, number>;

  constructor() {
    super('pomodoro');

    this.version(1).stores({
      images: '++id, createdAt',
    });

    this.version(2).stores({
      images: '++id, createdAt',
      tasks: '++id, day, [day+order], createdAt',
    });

    this.version(3).stores({
      images: '++id, createdAt',
      tasks: '++id, day, [day+order], createdAt',
      notes: '++id, updatedAt, createdAt',
    });
  }
}

export const db = new PomodoroDatabase();
