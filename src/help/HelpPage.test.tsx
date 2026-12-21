import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HelpPage } from './HelpPage';

describe('HelpPage', () => {
  it('сначала объясняет технику помодоро, затем — разделы приложения', () => {
    render(<HelpPage />);

    const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);

    expect(headings[0]).toBe('Как всё работает');
    expect(headings[1]).toBe('Техника помодоро');
    expect(headings).toEqual(
      expect.arrayContaining([
        'Техника помодоро',
        'Таймер',
        'Задачи',
        'Заметки',
        'Оформление',
        'Звук и уведомления',
        'Резервная копия',
      ]),
    );
    // Принцип техники идёт раньше разделов приложения
    expect(headings.indexOf('Техника помодоро')).toBeLessThan(headings.indexOf('Таймер'));
  });

  it('обходится без хоткеев и технических деталей', () => {
    render(<HelpPage />);

    expect(screen.queryByText(/Space/)).toBeNull();
    expect(screen.queryByText(/Ctrl\+Enter/)).toBeNull();
    expect(screen.queryByText(/localStorage|IndexedDB/i)).toBeNull();
  });
});
