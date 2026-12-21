import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { HelpButton } from './HelpButton';

describe('HelpButton', () => {
  it('открывает справку с разделами простым языком', async () => {
    const user = userEvent.setup();
    render(<HelpButton />);

    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByLabelText('Как пользоваться приложением'));

    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Как всё работает' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Таймер' })).toBeTruthy();
    expect(screen.getByText(/Нажмите «Старт» — начнётся фокус/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Копия и офлайн' })).toBeTruthy();
  });

  it('закрывается по Escape и по крестику', async () => {
    const user = userEvent.setup();
    render(<HelpButton />);

    await user.click(screen.getByLabelText('Как пользоваться приложением'));
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(screen.getByLabelText('Как пользоваться приложением'));
    await screen.findByRole('dialog');

    await user.click(screen.getByLabelText('Закрыть справку'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('закрывается по клику на подложку', async () => {
    const user = userEvent.setup();
    render(<HelpButton />);

    await user.click(screen.getByLabelText('Как пользоваться приложением'));
    const dialog = await screen.findByRole('dialog');
    const backdrop = dialog.previousElementSibling as HTMLElement;

    fireEvent.click(backdrop);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
