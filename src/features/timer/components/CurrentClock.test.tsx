import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CurrentClock } from './CurrentClock';

describe('CurrentClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 21, 14, 5, 7));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('показывает текущее системное время в формате ЧЧ:ММ:СС и день недели', () => {
    const { container } = render(<CurrentClock />);

    expect(container.textContent).toContain('14:05:07');
    expect(screen.getByText('Понедельник')).toBeTruthy();
  });

  it('обновляется каждую секунду без перезапуска', () => {
    const { container } = render(<CurrentClock />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.textContent).toContain('14:05:08');

    act(() => {
      vi.advanceTimersByTime(55_000);
    });
    expect(container.textContent).toContain('14:06:03');
  });
});
