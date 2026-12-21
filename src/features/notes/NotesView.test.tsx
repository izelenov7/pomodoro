import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { NotesView } from './NotesView';
import { createNote, listNotes } from './lib/noteStorage';
import { useNotesStore } from './store/notesStore';

function resetStore(): void {
  useNotesStore.setState({
    items: [],
    selectedId: null,
    status: 'idle',
    error: null,
    removed: [],
    draftTitle: '',
    draftBody: '',
    dirty: false,
    saving: false,
  });
}

describe('NotesView', () => {
  beforeEach(async () => {
    await db.notes.clear();
    resetStore();
  });

  afterEach(async () => {
    // дожидаемся отложенного автосохранения, чтобы таймеры не стреляли после теста
    await act(async () => {
      await useNotesStore.getState().flush();
    });
  });

  it('показывает пустой список и подсказку в редакторе', async () => {
    render(<NotesView />);

    expect(await screen.findByText('Заметок пока нет — создайте первую.')).toBeTruthy();
    expect(screen.getByText('Выберите заметку в списке или создайте новую')).toBeTruthy();
  });

  it('кнопка «Новая заметка» создаёт запись и открывает редактор', async () => {
    const user = userEvent.setup();
    render(<NotesView />);

    await user.click(await screen.findByRole('button', { name: 'Новая заметка' }));

    await waitFor(() => expect(useNotesStore.getState().selectedId).not.toBeNull());
    expect(screen.getByLabelText('Заголовок заметки')).toBeTruthy();
    expect(screen.getByLabelText('Текст заметки')).toBeTruthy();
    expect(await listNotes()).toHaveLength(1);
  });

  it('ввод сохраняется после потери фокуса', async () => {
    await createNote();
    render(<NotesView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Открыть заметку: Без названия' }));

    const titleField = await screen.findByLabelText('Заголовок заметки');

    fireEvent.change(titleField, { target: { value: 'Список покупок' } });
    fireEvent.blur(titleField);

    await waitFor(async () => {
      const notes = await listNotes();
      expect(notes[0].title).toBe('Список покупок');
    });
    expect(screen.getByText('Все изменения сохранены')).toBeTruthy();
  });

  it('список показывает заголовок, превью и дату изменения', async () => {
    await createNote('Покупки', 'Молоко и хлеб');
    render(<NotesView />);

    expect(await screen.findByText('Покупки')).toBeTruthy();
    expect(screen.getByText('Молоко и хлеб')).toBeTruthy();
    expect(screen.getByText(/^\d{2}:\d{2}$/)).toBeTruthy();
  });

  it('пустой заголовок показывается как «Без названия», пустое тело — как «Пусто»', async () => {
    await createNote('', '');
    render(<NotesView />);

    expect(await screen.findByText('Без названия')).toBeTruthy();
    expect(screen.getByText('Пусто')).toBeTruthy();
  });

  it('длинный текст в превью обрезается', async () => {
    await createNote('Длинная', `слово ${'а'.repeat(200)}`);
    render(<NotesView />);

    const preview = await screen.findByText(/слово ааа/);

    expect(preview.textContent?.endsWith('...')).toBe(true);
    expect(preview.textContent?.length ?? 0).toBeLessThan(120);
  });

  it('клик по заметке открывает её в редакторе', async () => {
    await createNote('Первая', 'Текст первой');
    render(<NotesView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Открыть заметку: Первая' }));

    await waitFor(() => expect(useNotesStore.getState().selectedId).not.toBeNull());
    expect((screen.getByLabelText('Текст заметки') as HTMLTextAreaElement).value).toBe(
      'Текст первой',
    );
  });

  it('удаление показывает плашку, а «Отменить» возвращает заметку', async () => {
    await createNote('Первая', 'Текст');
    render(<NotesView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Удалить заметку: Первая' }));

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByText('Заметка удалена')).toBeTruthy();
    await waitFor(async () => expect(await listNotes()).toHaveLength(0));

    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }));

    expect(await screen.findByText('Первая')).toBeTruthy();
    await waitFor(async () => expect(await listNotes()).toHaveLength(1));
  });

  it('переключение заметок сохраняет несохранённый текст предыдущей', async () => {
    await createNote('Первая', '');
    await createNote('Вторая', '');
    render(<NotesView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Открыть заметку: Вторая' }));
    await waitFor(() => expect(useNotesStore.getState().selectedId).not.toBeNull());

    fireEvent.change(screen.getByLabelText('Текст заметки'), {
      target: { value: 'черновик второй' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Открыть заметку: Первая' }));

    await waitFor(async () => {
      const notes = await listNotes();
      const second = notes.find((note) => note.title === 'Вторая');
      expect(second?.body).toBe('черновик второй');
    });
  });

  it('показывает ошибку хранилища, если она есть', async () => {
    render(<NotesView />);

    await waitFor(() => expect(useNotesStore.getState().status).toBe('ready'));

    act(() => {
      useNotesStore.setState({ error: 'Хранилище недоступно' });
    });

    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe('Хранилище недоступно');
  });
});
