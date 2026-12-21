import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/app/store/uiStore';
import { ViewNav } from './ViewNav';

function tabs(): HTMLElement[] {
  return screen.getAllByRole('tab');
}

describe('ViewNav', () => {
  beforeEach(() => {
    useUiStore.setState({ view: 'timer' });
  });

  it('держит roving tabindex: в таб-порядке только активная вкладка', () => {
    render(<ViewNav />);

    const [first, second] = tabs();

    expect(first?.getAttribute('tabindex')).toBe('0');
    expect(second?.getAttribute('tabindex')).toBe('-1');
  });

  it('стрелки переключают раздел и переносят фокус, на краях заворачивают', async () => {
    const user = userEvent.setup();
    render(<ViewNav />);

    const [first, second, last] = [tabs()[0], tabs()[1], tabs()[3]];

    first?.focus();
    await user.keyboard('{ArrowRight}');

    expect(useUiStore.getState().view).toBe('tasks');
    expect(document.activeElement).toBe(second);

    // От первой влево — заворот на последнюю
    await user.keyboard('{ArrowLeft}{ArrowLeft}');

    expect(useUiStore.getState().view).toBe('settings');
    expect(document.activeElement).toBe(last);
  });

  it('Home и End ведут к первому и последнему разделу', async () => {
    const user = userEvent.setup();
    render(<ViewNav />);

    const [first, last] = [tabs()[0], tabs()[3]];

    last?.focus();
    await user.keyboard('{Home}');
    expect(useUiStore.getState().view).toBe('timer');
    expect(document.activeElement).toBe(first);

    await user.keyboard('{End}');
    expect(useUiStore.getState().view).toBe('settings');
    expect(document.activeElement).toBe(last);
  });

  it('клик мышью переключает раздел и передаёт вкладке tab-фокус', async () => {
    const user = userEvent.setup();
    render(<ViewNav />);

    await user.click(tabs()[2] as HTMLElement);

    expect(useUiStore.getState().view).toBe('notes');
    expect(tabs()[2]?.getAttribute('aria-selected')).toBe('true');
    expect(tabs()[2]?.getAttribute('tabindex')).toBe('0');
  });
});
