import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { THEME_STORAGE_KEY, useUiStore } from '@/app/store/uiStore';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'light';
    useUiStore.setState({ view: 'timer', theme: 'light' });
  });

  it('показывает заголовок и раздел «Таймер» по умолчанию', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Помодоро' }).textContent).toBe('Помодоро');
    expect(screen.getByRole('tab', { name: 'Таймер' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').id).toBe('panel-timer');
  });

  it('переключает разделы по клику на вкладке', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('tab', { name: 'Задачи' }));

    expect(useUiStore.getState().view).toBe('tasks');
    expect(screen.getByRole('tab', { name: 'Задачи' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').id).toBe('panel-tasks');
    expect(screen.getByText(/Список дел на день/)).toBeTruthy();
  });

  it('переключает тему, обновляет data-theme и сохраняет выбор', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));

    expect(useUiStore.getState().theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });
});
