import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn().mockResolvedValue({ ok: true, json: [] }),
}));

import { Tasks } from '@/pages/Tasks';

describe('Tasks page', () => {
  it('renders header and new task button', async () => {
    render(<MemoryRouter><Tasks /></MemoryRouter>);
    expect(screen.getByTestId('tasks-page')).toBeInTheDocument();
    expect(screen.getByTestId('new-task-btn')).toBeInTheDocument();
  });

  it('renders all four Kanban columns after loading', async () => {
    render(<MemoryRouter><Tasks /></MemoryRouter>);
    await screen.findByTestId('kanban-col-backlog');
    expect(screen.getByTestId('kanban-col-in_progress')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-col-review')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-col-done')).toBeInTheDocument();
  });
});
