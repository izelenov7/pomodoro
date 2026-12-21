import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { toDayKey } from '@/shared/lib/day';
import { addTasks } from './lib/taskStorage';
import { useTasksStore } from './store/tasksStore';
import { TasksView } from './TasksView';

const TODAY = toDayKey();
const PAST_DAY = '2020-01-02';

function resetStore(): void {
  useTasksStore.setState({
    today: TODAY,
    day: TODAY,
    items: [],
    summaries: [],
    status: 'idle',
    error: null,
    showHistory: false,
    removed: [],
    activeTaskId: null,
    activeTask: null,
  });
}

describe('TasksView', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    window.localStorage.clear();
    resetStore();
  });

  it('показывает пустое состояние и сегодняшний день', async () => {
    render(<TasksView />);

    expect(await screen.findByText(/Задач на этот день пока нет/)).toBeTruthy();
    expect(screen.getByText(/Сегодня/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Задачи' })).toBeTruthy();
  });

  it('кнопка «Добавить» недоступна при пустом поле', async () => {
    render(<TasksView />);

    const button = (await screen.findByRole('button', { name: 'Добавить' })) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
  });

  it('многострочный ввод с Ctrl+Enter создаёт несколько задач', async () => {
    const user = userEvent.setup();
    render(<TasksView />);

    const field = await screen.findByPlaceholderText('Каждая строка становится отдельной задачей');

    await user.type(field, 'Первая{Enter}Вторая');
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(await screen.findByText('Первая')).toBeTruthy();
    expect(screen.getByText('Вторая')).toBeTruthy();
    await waitFor(async () => expect(await db.tasks.count()).toBe(2));
    expect((field as HTMLTextAreaElement).value).toBe('');
  });

  it('отметка выполнения обновляет счётчик и прогресс', async () => {
    await addTasks(TODAY, ['Первая', 'Вторая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByLabelText('Отметить выполнение: Первая'));

    expect(await screen.findByText('Выполнено 1 из 2')).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
  });

  it('отметка выполнения не меняет структуру ряда — деформации нет', async () => {
    await addTasks(TODAY, ['Первая']);
    render(<TasksView />);

    const title = await screen.findByLabelText('Изменить название: Первая');
    const row = title.closest('li');
    const before = row?.childElementCount;

    fireEvent.click(screen.getByLabelText('Отметить выполнение: Первая'));
    await waitFor(() => expect(useTasksStore.getState().items[0]?.done).toBe(true));

    expect(row?.childElementCount).toBe(before);
  });

  it('удаление показывает плашку, а «Отменить» возвращает задачу', async () => {
    await addTasks(TODAY, ['Первая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Удалить задачу: Первая' }));

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByText('Задача удалена')).toBeTruthy();
    await waitFor(() => expect(useTasksStore.getState().items).toHaveLength(0));

    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }));

    expect(await screen.findByText('Первая')).toBeTruthy();
    await waitFor(async () => expect(await db.tasks.count()).toBe(1));
  });

  it('кнопки порядка меняют последовательность задач', async () => {
    await addTasks(TODAY, ['Первая', 'Вторая']);
    render(<TasksView />);

    await screen.findByText('Первая');

    const downButtons = screen.getAllByLabelText('Переместить ниже');
    fireEvent.click(downButtons[0]);

    await waitFor(() =>
      expect(useTasksStore.getState().items.map((task) => task.title)).toEqual([
        'Вторая',
        'Первая',
      ]),
    );
  });

  it('выбор активной задачи отмечается в списке и в хранилище', async () => {
    await addTasks(TODAY, ['Первая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByLabelText('Сделать активной: Первая'));

    await waitFor(() => expect(useTasksStore.getState().activeTask?.title).toBe('Первая'));
    expect(
      screen.getByLabelText('Снять активную задачу: Первая').getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('название правится по клику и сохраняется по потере фокуса', async () => {
    await addTasks(TODAY, ['Старое']);
    render(<TasksView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Изменить название: Старое' }));

    const input = screen.getByLabelText('Название задачи');

    fireEvent.change(input, { target: { value: 'Новое' } });
    fireEvent.blur(input);

    await waitFor(() => expect(useTasksStore.getState().items[0].title).toBe('Новое'));
    await waitFor(async () => expect((await db.tasks.toCollection().first())?.title).toBe('Новое'));
  });

  it('показывает счётчик фокусов у активной задачи', async () => {
    await addTasks(TODAY, ['Первая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByLabelText('Сделать активной: Первая'));
    await waitFor(() => expect(useTasksStore.getState().activeTask?.id).toBeGreaterThan(0));

    await useTasksStore.getState().registerCompletedFocus();

    expect(await screen.findByText('фокусов: 1')).toBeTruthy();
  });

  it('история показывает дни и задачи выбранного дня', async () => {
    await addTasks(TODAY, ['Сегодняшняя']);
    await addTasks(PAST_DAY, ['Старая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByRole('button', { name: 'История' }));

    expect(await screen.findByRole('heading', { name: 'История' })).toBeTruthy();
    expect(await screen.findByText('2 января 2020')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(PAST_DAY) }));

    expect(await screen.findByText('Старая')).toBeTruthy();
    expect(screen.getByText('перенести на сегодня')).toBeTruthy();
    expect(screen.queryByText('Удалить')).toBeNull();
  });

  it('перенос из истории возвращает к сегодняшнему дню', async () => {
    await addTasks(PAST_DAY, ['Старая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByRole('button', { name: 'История' }));
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(PAST_DAY) }));
    fireEvent.click(await screen.findByText('перенести на сегодня'));

    await waitFor(() => expect(useTasksStore.getState().day).toBe(TODAY));
    expect(await screen.findByText('Старая')).toBeTruthy();
    expect(useTasksStore.getState().showHistory).toBe(false);
  });

  it('возврат из истории показывает задачи сегодняшнего дня', async () => {
    await addTasks(TODAY, ['Сегодняшняя']);
    await addTasks(PAST_DAY, ['Старая']);
    render(<TasksView />);

    fireEvent.click(await screen.findByRole('button', { name: 'История' }));
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(PAST_DAY) }));
    await screen.findByText('Старая');

    fireEvent.click(screen.getByRole('button', { name: 'К сегодняшним' }));

    expect(await screen.findByText('Сегодняшняя')).toBeTruthy();
    expect(useTasksStore.getState().day).toBe(TODAY);
  });
});
