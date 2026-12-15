import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { BACKGROUND_EFFECTS, EFFECT_LABELS } from '../lib/themes';
import { useBackgroundStore } from '../store/backgroundStore';
import { BackgroundSettingsCard } from './BackgroundSettingsCard';

describe('BackgroundSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
  });

  it('показывает все эффекты и отмечает текущий', () => {
    render(<BackgroundSettingsCard />);

    const group = screen.getByRole('radiogroup', { name: 'Эффект фона' });

    for (const id of BACKGROUND_EFFECTS) {
      expect(within(group).getByRole('radio', { name: EFFECT_LABELS[id] })).toBeTruthy();
    }

    expect(
      within(group).getByRole('radio', { name: EFFECT_LABELS.waves }).getAttribute('aria-checked'),
    ).toBe('true');
  });

  it('выбор эффекта сохраняется', async () => {
    const user = userEvent.setup();
    render(<BackgroundSettingsCard />);

    await user.click(screen.getByRole('radio', { name: 'Пыль и светлячки' }));

    expect(useBackgroundStore.getState().effect).toBe('dust');
  });

  it('ползунки меняют плотность оверлея и скорость', () => {
    render(<BackgroundSettingsCard />);

    const [overlay, speed] = screen.getAllByRole('slider');

    fireEvent.change(overlay, { target: { value: '50' } });
    expect(useBackgroundStore.getState().overlayOpacity).toBe(0.5);
    expect(screen.getByText('50%')).toBeTruthy();

    fireEvent.change(speed, { target: { value: '150' } });
    expect(useBackgroundStore.getState().speed).toBe(1.5);
    expect(screen.getByText('150%')).toBeTruthy();
  });

  it('флажок анимации переключается и сохраняется', async () => {
    const user = userEvent.setup();
    render(<BackgroundSettingsCard />);

    await user.click(screen.getByRole('checkbox', { name: 'Анимация фона' }));

    expect(useBackgroundStore.getState().animate).toBe(false);
  });
});
