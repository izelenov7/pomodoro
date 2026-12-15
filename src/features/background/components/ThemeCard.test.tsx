import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { THEME_IDS, THEMES } from '../lib/themes';
import { THEME_STORAGE_KEY } from '../lib/themeStorage';
import { useBackgroundStore } from '../store/backgroundStore';
import { ThemeCard } from './ThemeCard';

describe('ThemeCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
  });

  it('показывает все темы каталога', () => {
    render(<ThemeCard />);

    const group = screen.getByRole('radiogroup', { name: 'Тема оформления' });

    for (const id of THEME_IDS) {
      expect(within(group).getByRole('radio', { name: new RegExp(THEMES[id].label) })).toBeTruthy();
    }
  });

  it('отмечает текущую тему как выбранную', () => {
    render(<ThemeCard />);

    expect(screen.getByRole('radio', { name: /Ясный день/ }).getAttribute('aria-checked')).toBe(
      'true',
    );
    expect(screen.getByRole('radio', { name: /Лес/ }).getAttribute('aria-checked')).toBe('false');
  });

  it('показывает схему и фирменный эффект каждой темы', () => {
    render(<ThemeCard />);

    expect(screen.getByRole('radio', { name: /Ночь/ }).textContent).toContain('тёмная');
    expect(screen.getByRole('radio', { name: /Утро/ }).textContent).toContain('Аврора');
  });

  it('выбор темы сохраняет её и ставит фирменный эффект', async () => {
    const user = userEvent.setup();
    render(<ThemeCard />);

    await user.click(screen.getByRole('radio', { name: /Закат/ }));

    const state = useBackgroundStore.getState();
    expect(state.themeId).toBe('sunset');
    expect(state.effect).toBe(THEMES.sunset.effect);
    expect(state.lastThemeByScheme.dark).toBe('sunset');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('sunset');
  });
});
