import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import Forbidden from '../src/components/forbidden/forbidden';

describe('Forbidden', () => {
  it('renders the forbidden message and reason', () => {
    render(<Forbidden reason="Test reason" />);
    expect(screen.getByText('403 — Forbidden')).toBeInTheDocument();
    expect(screen.getByText('Test reason')).toBeInTheDocument();
  });
});
