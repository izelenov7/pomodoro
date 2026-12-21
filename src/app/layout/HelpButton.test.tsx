import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HelpButton } from './HelpButton';

describe('HelpButton', () => {
  it('ведёт на страницу справки в новой вкладке', () => {
    render(<HelpButton />);

    const link = screen.getByLabelText('Как пользоваться приложением');

    expect(link.getAttribute('href')).toBe('/help.html');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });
});
