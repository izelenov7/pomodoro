import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/shared/db/database';
import { toDayKey } from '@/shared/lib/day';
import { useTasksStore } from '@/features/tasks/store/tasksStore';
import { DataSettingsCard } from './DataSettingsCard';

const today = toDayKey();

function backupJson(patch: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app: 'pomodoro',
    version: 1,
    exportedAt: new Date('2026-12-21T10:00:00Z').getTime(),
    settings: {},
    tasks: [
      {
        id: 7,
        title: 'Задача из копии',
        done: false,
        day: today,
        order: 1,
        createdAt: 1,
        completedAt: null,
        focusCount: 0,
      },
    ],
    notes: [],
    activeTaskId: null,
    ...patch,
  });
}

function pickFile(content: string, name = 'backup.json'): void {
  const input = screen.getByLabelText('Файл резервной копии');
  const file = new File([content], name, { type: 'application/json' });

  fireEvent.change(input, { target: { files: [file] } });
}

describe('DataSettingsCard', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.tasks.clear();
    await db.notes.clear();
    useTasksStore.setState({ removed: [] });

    URL.createObjectURL = vi.fn(() => 'blob:mock');
    URL.revokeObjectURL = vi.fn();
  });

  it('экспорт скачивает JSON с данными приложения', async () => {
    const user = userEvent.setup();
    let downloaded = '';
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download;
    });

    render(<DataSettingsCard />);
    await user.click(screen.getByRole('button', { name: 'Экспорт' }));

    expect(await screen.findByText(/Файл pomodoro-\d{4}-\d{2}-\d{2}\.json сохранён/)).toBeTruthy();
    expect(downloaded).toMatch(/^pomodoro-\d{4}-\d{2}-\d{2}\.json$/);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);

    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob;
    const parsed = JSON.parse(await blob.text());

    expect(parsed.app).toBe('pomodoro');
    expect(parsed.version).toBe(1);
    expect(Array.isArray(parsed.tasks)).toBe(true);

    click.mockRestore();
  });

  it('импорт показывает подтверждение и заменяет данные', async () => {
    const user = userEvent.setup();
    await db.tasks.add({
      title: 'Старая задача',
      done: false,
      day: today,
      order: 1,
      createdAt: 1,
      completedAt: null,
      focusCount: 0,
    });

    render(<DataSettingsCard />);
    pickFile(backupJson(), 'моя-копия.json');

    const confirmButton = await screen.findByRole('button', { name: 'Заменить' });
    expect(screen.getByText(/моя-копия\.json/)).toBeTruthy();
    expect(screen.getByText(/задач\s*1/)).toBeTruthy();

    await user.click(confirmButton);

    expect(await screen.findByText('Импортировано — задач: 1, заметок: 0')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Заменить' })).toBeNull();

    const tasks = await db.tasks.toArray();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ id: 7, title: 'Задача из копии' });
  });

  it('отмена подтверждения оставляет данные нетронутыми', async () => {
    const user = userEvent.setup();
    await db.tasks.add({
      title: 'Старая задача',
      done: false,
      day: today,
      order: 1,
      createdAt: 1,
      completedAt: null,
      focusCount: 0,
    });

    render(<DataSettingsCard />);
    pickFile(backupJson());

    await user.click(await screen.findByRole('button', { name: 'Отмена' }));

    expect(screen.queryByRole('button', { name: 'Заменить' })).toBeNull();

    const tasks = await db.tasks.toArray();
    expect(tasks.map((task) => task.title)).toEqual(['Старая задача']);
  });

  it('битый файл показывает ошибку без подтверждения', async () => {
    render(<DataSettingsCard />);
    pickFile('это не json');

    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe('Файл не является корректным JSON');
    expect(screen.queryByRole('button', { name: 'Заменить' })).toBeNull();
  });
});
