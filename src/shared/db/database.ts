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

/**
 * IndexedDB нужен для пользовательских изображений: blob в localStorage не помещается.
 * Настройки намеренно остались в localStorage — они мелкие и читаются синхронно до первого кадра.
 */
class PomodoroDatabase extends Dexie {
  images!: Table<BackgroundImageRecord, number>;

  constructor() {
    super('pomodoro');
    this.version(1).stores({
      images: '++id, createdAt',
    });
  }
}

export const db = new PomodoroDatabase();
