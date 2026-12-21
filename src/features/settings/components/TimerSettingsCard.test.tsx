import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { TIMER_SETTINGS_STORAGE_KEY } from '@/features/timer/lib/settingsStorage';
import { DEFAULT_TIMER_SETTINGS } from '@/features/timer/lib/timerEngine';
import { useTimerStore } from '@/features/timer/store/timerStore';
import { TimerSettingsCard } from './TimerSettingsCard';

function stored(): Record<string, unknown> {
  return JSON.parse(window.localStorage.getItem(TIMER_SETTINGS_STORAGE_KEY) ?? '{}');
}

function numberInput(label: string): HTMLInputElement {
  return screen.getByLabelText(label) as HTMLInputElement;
}

function checkbox(): HTMLInputElement {
  return screen.getByRole('checkbox', { name: /Автоматически начинать/ }) as HTMLInputElement;
}

describe('TimerSettingsCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useTimerStore.getState().updateSettings({ ...DEFAULT_TIMER_SETTINGS });
    useTimerStore.getState().reset();
  });

  it('показывает текущие значения настроек', () => {
    render(<TimerSettingsCard />);

    expect(numberInput('Фокус, минут').value).toBe('25');
    expect(numberInput('Короткий перерыв, минут').value).toBe('5');
    expect(numberInput('Длинный перерыв, минут').value).toBe('15');
    expect(numberInput('Циклов до длинного перерыва').value).toBe('4');
    expect(checkbox().checked).toBe(true);
  });

  it('ввод новой длительности сразу применяется и сохраняется', async () => {
    const user = userEvent.setup();
    render(<TimerSettingsCard />);

    const input = numberInput('Фокус, минут');
    await user.clear(input);
    await user.type(input, '45');
    fireEvent.blur(input);

    expect(useTimerStore.getState().settings.focusMinutes).toBe(45);
    expect(stored().focusMinutes).toBe(45);
    expect(input.value).toBe('45');
  });

  it('выход за диапазон зажимается нормализацией', async () => {
    const user = userEvent.setup();
    render(<TimerSettingsCard />);

    const input = numberInput('Фокус, минут');
    await user.clear(input);
    await user.type(input, '999');
    fireEvent.blur(input);

    expect(useTimerStore.getState().settings.focusMinutes).toBe(180);
    expect(input.value).toBe('180');
  });

  it('пустое поле не меняет настройки, после blur возвращается значение', async () => {
    const user = userEvent.setup();
    render(<TimerSettingsCard />);

    const input = numberInput('Короткий перерыв, минут');
    await user.clear(input);
    fireEvent.blur(input);

    expect(useTimerStore.getState().settings.shortBreakMinutes).toBe(5);
    expect(input.value).toBe('5');
  });

  it('флажок автозапуска переключается и сохраняется', async () => {
    const user = userEvent.setup();
    render(<TimerSettingsCard />);

    await user.click(checkbox());

    expect(useTimerStore.getState().settings.autoStartNextPhase).toBe(false);
    expect(stored().autoStartNextPhase).toBe(false);
  });

  it('кнопка «По умолчанию» возвращает 25 / 5 / 15 / 4', async () => {
    const user = userEvent.setup();
    useTimerStore.getState().updateSettings({ focusMinutes: 90, cyclesUntilLongBreak: 8 });
    render(<TimerSettingsCard />);

    await user.click(screen.getByRole('button', { name: 'По умолчанию' }));

    const { settings } = useTimerStore.getState();
    expect(settings.focusMinutes).toBe(25);
    expect(settings.shortBreakMinutes).toBe(5);
    expect(settings.longBreakMinutes).toBe(15);
    expect(settings.cyclesUntilLongBreak).toBe(4);
    expect(numberInput('Фокус, минут').value).toBe('25');
  });
});
