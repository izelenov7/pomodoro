import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { useUiStore } from '@/app/store/uiStore';
import { DEFAULT_BACKGROUND_SETTINGS } from '@/features/background/lib/backgroundSettings';
import { THEME_STORAGE_KEY } from '@/features/background/lib/themeStorage';
import { useBackgroundStore } from '@/features/background/store/backgroundStore';
import { db } from '@/shared/db/database';

describe('App', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'daylight';
    document.documentElement.dataset.scheme = 'light';
    useUiStore.setState({ view: 'timer' });
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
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
    expect(await screen.findByRole('heading', { name: 'Задачи' })).toBeTruthy();
  });

  it('переключает тему на тёмную схему и сохраняет выбор', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));

    const state = useBackgroundStore.getState();
    expect(state.themeId).toBe('night');
    expect(state.lastThemeByScheme.dark).toBe('night');
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(document.documentElement.dataset.scheme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('night');
  });

  it('повторное нажатие возвращает светлую тему', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));
    await user.click(screen.getByRole('button', { name: 'Включить светлую тему' }));

    expect(useBackgroundStore.getState().themeId).toBe('daylight');
    expect(document.documentElement.dataset.scheme).toBe('light');
  });

  it('внизу страницы есть ссылка на телеграм автора', () => {
    render(<App />);

    const link = screen.getByRole('link', { name: 'Связаться с автором проекта' });

    expect(link.getAttribute('href')).toBe('https://t.me/igorqx');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('в шапке есть кнопка справки', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByLabelText('Как пользоваться приложением'));

    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});
