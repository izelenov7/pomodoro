import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/app/store/uiStore';
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
} from '../lib/backgroundSettings';
import { BACKGROUND_PRESETS } from '../lib/presets';
import { useBackgroundStore } from '../store/backgroundStore';
import { BackgroundSettingsCard } from './BackgroundSettingsCard';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(BACKGROUND_SETTINGS_STORAGE_KEY) ?? '{}');
}

function presetGroup(): HTMLElement {
  return screen.getByRole('radiogroup', { name: 'Пресет фона' });
}

function effectGroup(): HTMLElement {
  return screen.getByRole('radiogroup', { name: 'Эффект фона' });
}

describe('BackgroundSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useUiStore.setState({ theme: 'light', view: 'settings' });
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS });
  });

  it('показывает пресеты только текущей темы', () => {
    render(<BackgroundSettingsCard />);

    const group = presetGroup();
    expect(within(group).getByRole('radio', { name: /Ясный день/ })).toBeTruthy();
    expect(within(group).getByRole('radio', { name: /Утро/ })).toBeTruthy();
    expect(within(group).queryByRole('radio', { name: /Ночь/ })).toBeNull();
    expect(within(group).queryByRole('radio', { name: /Лес/ })).toBeNull();
  });

  it('в тёмной теме показывает тёмные пресеты', () => {
    useUiStore.setState({ theme: 'dark' });
    render(<BackgroundSettingsCard />);

    const group = presetGroup();
    expect(within(group).getByRole('radio', { name: /Ночь/ })).toBeTruthy();
    expect(within(group).getByRole('radio', { name: /Лес/ })).toBeTruthy();
    expect(within(group).getByRole('radio', { name: /Закат/ })).toBeTruthy();
    expect(within(group).queryByRole('radio', { name: /Утро/ })).toBeNull();
  });

  it('выбор пресета меняет эффект на свойственный ему и сохраняет выбор', async () => {
    const user = userEvent.setup();
    render(<BackgroundSettingsCard />);

    await user.click(within(presetGroup()).getByRole('radio', { name: /Утро/ }));

    const state = useBackgroundStore.getState();
    expect(state.presetId).toBe('morning');
    expect(state.effect).toBe(BACKGROUND_PRESETS.morning.effect);
    expect(stored().presetId).toBe('morning');
    expect(stored().effect).toBe(BACKGROUND_PRESETS.morning.effect);
  });

  it('предлагает четыре эффекта, включая отключённый', async () => {
    const user = userEvent.setup();
    render(<BackgroundSettingsCard />);

    const group = effectGroup();
    for (const label of ['Аврора', 'Пыль и светлячки', 'Волны', 'Без анимации']) {
      expect(within(group).getByRole('radio', { name: label })).toBeTruthy();
    }

    await user.click(within(group).getByRole('radio', { name: 'Без анимации' }));

    expect(useBackgroundStore.getState().effect).toBe('none');
  });

  it('ползунки меняют плотность оверлея и скорость', () => {
    render(<BackgroundSettingsCard />);

    const [overlay, speed] = screen.getAllByRole('slider');

    fireEvent.change(overlay, { target: { value: '50' } });
    expect(useBackgroundStore.getState().overlayOpacity).toBe(0.5);
    expect(stored().overlayOpacity).toBe(0.5);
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
    expect(stored().animate).toBe(false);
  });
});
