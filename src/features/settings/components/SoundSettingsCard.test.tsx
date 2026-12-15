import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/audio/audioEngine', () => ({
  playSound: vi.fn().mockResolvedValue(undefined),
  unlockAudio: vi.fn().mockResolvedValue(undefined),
  isAudioSupported: vi.fn(() => true),
}));

import { isAudioSupported, playSound } from '@/shared/audio/audioEngine';
import { SOUND_IDS, SOUND_RECIPES } from '@/shared/audio/sounds';
import { DEFAULT_SOUND_SETTINGS, SOUND_SETTINGS_STORAGE_KEY } from '../lib/soundSettings';
import { useSoundStore } from '../store/soundStore';
import { SoundSettingsCard } from './SoundSettingsCard';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? '{}');
}

function groups() {
  return {
    focus: screen.getByRole('radiogroup', { name: 'Сигнал окончания фокуса' }),
    breaks: screen.getByRole('radiogroup', { name: 'Сигнал окончания перерыва' }),
  };
}

describe('SoundSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(isAudioSupported).mockReturnValue(true);
    useSoundStore.setState({ ...DEFAULT_SOUND_SETTINGS });
  });

  it('показывает весь каталог сигналов в обеих группах и дефолты', () => {
    render(<SoundSettingsCard />);

    const { focus, breaks } = groups();

    for (const id of SOUND_IDS) {
      expect(within(focus).getByRole('radio', { name: SOUND_RECIPES[id].label })).toBeTruthy();
      expect(within(breaks).getByRole('radio', { name: SOUND_RECIPES[id].label })).toBeTruthy();
    }

    expect(within(focus).getByRole('radio', { name: 'Дин-дон' }).getAttribute('aria-checked')).toBe(
      'true',
    );
    expect(
      within(breaks).getByRole('radio', { name: 'Арпеджио' }).getAttribute('aria-checked'),
    ).toBe('true');
    expect(screen.getByText('70%')).toBeTruthy();
  });

  it('выбор сигнала для фокуса не задевает сигнал перерыва и сохраняется', async () => {
    const user = userEvent.setup();
    render(<SoundSettingsCard />);

    const { focus } = groups();
    await user.click(within(focus).getByRole('radio', { name: 'Мягкий колокол' }));

    const state = useSoundStore.getState();
    expect(state.focusEndSound).toBe('bell');
    expect(state.breakEndSound).toBe(DEFAULT_SOUND_SETTINGS.breakEndSound);
    expect(stored().focusEndSound).toBe('bell');
  });

  it('прослушать играет выбранный сигнал с текущей громкостью', async () => {
    const user = userEvent.setup();
    useSoundStore.setState({ volume: 0.4 });
    render(<SoundSettingsCard />);

    await user.click(screen.getAllByRole('button', { name: 'Прослушать' })[0]);

    expect(playSound).toHaveBeenCalledWith('chime', 0.4);
  });

  it('ползунок меняет громкость и её подпись', () => {
    render(<SoundSettingsCard />);

    fireEvent.change(screen.getByRole('slider', { name: /Громкость/ }), {
      target: { value: '45' },
    });

    expect(useSoundStore.getState().volume).toBe(0.45);
    expect(stored().volume).toBe(0.45);
    expect(screen.getByText('45%')).toBeTruthy();
  });

  it('выключенные уведомления не мешают прослушиванию', async () => {
    const user = userEvent.setup();
    render(<SoundSettingsCard />);

    await user.click(screen.getByRole('checkbox', { name: 'Звуковые уведомления' }));
    expect(useSoundStore.getState().enabled).toBe(false);

    await user.click(screen.getAllByRole('button', { name: 'Прослушать' })[1]);

    expect(playSound).toHaveBeenCalledWith('harp', DEFAULT_SOUND_SETTINGS.volume);
  });

  it('предупреждает, если браузер не поддерживает Web Audio', () => {
    vi.mocked(isAudioSupported).mockReturnValue(false);
    render(<SoundSettingsCard />);

    expect(screen.getByText(/не поддерживает Web Audio API/)).toBeTruthy();
  });
});
