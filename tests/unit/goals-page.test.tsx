import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn().mockResolvedValue({ ok: true, json: [] }),
}));

import { Goals } from '@/pages/Goals';

describe('Goals page', () => {
  it('renders header and new goal button', async () => {
    render(<MemoryRouter><Goals /></MemoryRouter>);
    expect(screen.getByTestId('goals-page')).toBeInTheDocument();
    expect(screen.getByTestId('new-goal-btn')).toBeInTheDocument();
  });

  it('shows empty state when no goals', async () => {
    render(<MemoryRouter><Goals /></MemoryRouter>);
    await screen.findByTestId('goals-empty');
    expect(screen.getByText('No goals yet.')).toBeInTheDocument();
  });
});
