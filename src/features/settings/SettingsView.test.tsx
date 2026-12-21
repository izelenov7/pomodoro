import 'fake-indexeddb/auto';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { SettingsView } from './SettingsView';

function tablist(): HTMLElement {
  return screen.getByRole('tablist', { name: 'Разделы настроек' });
}

function tabs(): HTMLElement[] {
  return within(tablist()).getAllByRole('tab');
}

function heading(name: string): HTMLElement {
  return screen.getByRole('heading', { name });
}

describe('SettingsView', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('по умолчанию открыта вкладка «Таймер»', () => {
    render(<SettingsView />);

    expect(heading('Таймер')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Звук' })).toBeNull();
    expect(screen.getByRole('tabpanel').id).toBe('settings-panel-timer');
    expect(tabs()[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('клик переключает группы карточек', async () => {
    const user = userEvent.setup();
    render(<SettingsView />);

    await user.click(within(tablist()).getByRole('tab', { name: 'Звук' }));
    expect(heading('Звук')).toBeTruthy();
    expect(heading('Уведомления')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Таймер' })).toBeNull();

    await user.click(within(tablist()).getByRole('tab', { name: 'Оформление' }));
    expect(heading('Тема')).toBeTruthy();
    expect(heading('Фон')).toBeTruthy();
    expect(heading('Своё изображение')).toBeTruthy();

    await user.click(within(tablist()).getByRole('tab', { name: 'Данные' }));
    expect(heading('Данные')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Экспорт' })).toBeTruthy();
  });

  it('стрелки и Home/End переключают вкладки с переносом фокуса', async () => {
    const user = userEvent.setup();
    render(<SettingsView />);

    tabs()[0]?.focus();
    await user.keyboard('{ArrowRight}');

    expect(heading('Звук')).toBeTruthy();
    expect(document.activeElement).toBe(tabs()[1]);

    await user.keyboard('{End}');
    expect(heading('Данные')).toBeTruthy();
    expect(document.activeElement).toBe(tabs()[3]);

    await user.keyboard('{Home}');
    expect(heading('Таймер')).toBeTruthy();
    expect(document.activeElement).toBe(tabs()[0]);
  });

  it('roving tabindex и aria-связка панели с активной вкладкой', async () => {
    const user = userEvent.setup();
    render(<SettingsView />);

    expect(tabs().map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);

    await user.click(tabs()[2] as HTMLElement);

    expect(tabs().map((tab) => tab.getAttribute('tabindex'))).toEqual(['-1', '-1', '0', '-1']);
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(
      'settings-tab-appearance',
    );
  });
});
