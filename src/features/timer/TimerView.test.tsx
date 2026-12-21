import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useTasksStore } from '@/features/tasks/store/tasksStore';
import { TimerView } from './TimerView';
import { useTimerTicker } from './hooks/useTimerTicker';
import { DEFAULT_TIMER_SETTINGS } from './lib/timerEngine';
import { useTimerStore } from './store/timerStore';

function TickerHarness() {
  useTimerTicker(250);

  return null;
}

/**
 * Фейковые таймеры здесь не используются: у Motion есть бесконечная пульсация индикатора фазы,
 * и вместе с userEvent она уводит тест в таймаут. Время передаём в tick() явно.
 */
describe('TimerView', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
    useTasksStore.setState({ activeTask: null, activeTaskId: null });

    const store = useTimerStore.getState();
    store.updateSettings({ ...DEFAULT_TIMER_SETTINGS, cyclesUntilLongBreak: 4 });
    store.reset();
  });

  it('показывает фазу, остаток и кольцо прогресса', () => {
    render(<TimerView />);

    expect(screen.getByText('Фокус')).toBeTruthy();
    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Осталось 25:00 из 25:00' })).toBeTruthy();
  });

  it('показывает цифровые часы текущего времени', () => {
    render(<TimerView />);

    expect(screen.getByTestId('current-clock').textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });

  it('кнопка Старт запускает отсчёт и становится Паузой', async () => {
    const user = userEvent.setup();
    render(<TimerView />);

    await user.click(screen.getByRole('button', { name: 'Старт' }));

    expect(useTimerStore.getState().status).toBe('running');
    expect(screen.getByRole('button', { name: 'Пауза' })).toBeTruthy();
  });

  it('по завершении фокуса меняет фазу и заполняет точку цикла', async () => {
    render(<TimerView />);

    act(() => {
      useTimerStore.getState().start();
    });

    const endsAt = useTimerStore.getState().endsAt ?? 0;

    act(() => {
      useTimerStore.getState().tick(endsAt);
    });

    expect(await screen.findByText('Короткий перерыв')).toBeTruthy();
    expect(screen.getByText('05:00')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Завершено 1 из 4 фокусов цикла' })).toBeTruthy();
    expect(screen.getByText(/всего фокусов: 1/)).toBeTruthy();
    expect(useTimerStore.getState().completedFocusTotal).toBe(1);
  });

  it('через реальный тикер: фокус истекает сам, счётчик и точка цикла обновляются', async () => {
    render(
      <>
        <TickerHarness />
        <TimerView />
      </>,
    );

    act(() => {
      useTimerStore.getState().updateSettings({
        focusMinutes: 0.05, // 3 секунды — минимальная допустимая длительность
        shortBreakMinutes: 0.05,
        longBreakMinutes: 0.15,
        cyclesUntilLongBreak: 2,
        autoStartNextPhase: true,
      });
      useTimerStore.getState().start();
    });

    // Реальные таймеры, а не фейковые: Motion с фейковыми замерзает и ломает соседние тесты (§6.4)
    expect(await screen.findByText(/всего фокусов: 1/, undefined, { timeout: 6000 })).toBeTruthy();
    expect(screen.getByText(/Цикл 1 из 2/)).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Завершено 1 из 2 фокусов цикла' })).toBeTruthy();

    const state = useTimerStore.getState();
    expect(state.phase).toBe('shortBreak');
    expect(state.completedFocusCycles).toBe(1);
    expect(state.completedFocusTotal).toBe(1);
  }, 10_000);

  it('кнопка Пропустить переводит в короткий перерыв без засчёта цикла', async () => {
    const user = userEvent.setup();
    render(<TimerView />);

    await user.click(screen.getByRole('button', { name: 'Пропустить' }));

    expect(useTimerStore.getState().phase).toBe('shortBreak');
    expect(useTimerStore.getState().completedFocusTotal).toBe(0);
    expect(await screen.findByText('Короткий перерыв')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Завершено 0 из 4 фокусов цикла' })).toBeTruthy();
  });

  it('показывает подсказку о горячих клавишах', () => {
    render(<TimerView />);

    expect(screen.getByText(/Space — старт и пауза/)).toBeTruthy();
  });

  it('без ?debug=1 скрывает отладочную панель', () => {
    render(<TimerView />);

    expect(screen.queryByText('Журнал событий')).toBeNull();
  });

  it('с ?debug=1 показывает отладочную панель вместе с основным UI', () => {
    window.history.replaceState({}, '', '/?debug=1');
    render(<TimerView />);

    expect(screen.getByText('Журнал событий')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Осталось 25:00 из 25:00' })).toBeTruthy();
  });

  it('показывает активную задачу под кольцом и сбрасывает её крестиком', async () => {
    const user = userEvent.setup();
    useTasksStore.setState({
      activeTaskId: 5,
      activeTask: {
        id: 5,
        title: 'Пишу отчёт',
        done: false,
        day: '2026-12-21',
        order: 1,
        createdAt: 1,
        completedAt: null,
        focusCount: 2,
      },
    });

    render(<TimerView />);

    expect(screen.getByText('Пишу отчёт')).toBeTruthy();
    expect(screen.getByText('фокусов: 2')).toBeTruthy();

    await user.click(screen.getByLabelText('Сбросить активную задачу'));

    expect(useTasksStore.getState().activeTask).toBeNull();
    expect(screen.queryByText('Пишу отчёт')).toBeNull();
  });
});
