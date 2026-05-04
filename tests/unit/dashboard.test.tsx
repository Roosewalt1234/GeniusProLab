import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MetricTile } from '@/pages/Dashboard/MetricTile';
import { ActiveAgentsPanel } from '@/pages/Dashboard/ActiveAgentsPanel';
import { ActivityFeed } from '@/pages/Dashboard/ActivityFeed';

describe('MetricTile', () => {
  it('renders value and label', () => {
    render(<MetricTile label="Agents Active" value={3} color="green" />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Agents Active')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<MetricTile label="Tasks" value={12} color="purple" onClick={onClick} />);
    screen.getByText('12').closest('button')!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('ActiveAgentsPanel', () => {
  it('shows empty message when no agents', () => {
    render(<ActiveAgentsPanel agents={[]} />);
    expect(screen.getByText(/No agents configured/)).toBeInTheDocument();
  });

  it('renders agent rows', () => {
    render(<ActiveAgentsPanel agents={[
      { id: 'a1', name: 'Marketing', status: 'running', activity: 'writing…' },
    ]} />);
    expect(screen.getByTestId('agent-row-a1')).toBeInTheDocument();
    expect(screen.getByText('Marketing')).toBeInTheDocument();
  });
});

describe('ActivityFeed', () => {
  it('shows empty message when no events', () => {
    render(<ActivityFeed events={[]} />);
    expect(screen.getByText(/No activity yet/)).toBeInTheDocument();
  });

  it('renders events', () => {
    render(<MemoryRouter><ActivityFeed events={[
      { id: 'e1', summary: 'Blog post done', agent_id: 'a1', event_type: 'task_done', recorded_at: new Date().toISOString() },
    ]} /></MemoryRouter>);
    expect(screen.getByTestId('activity-event-e1')).toBeInTheDocument();
    expect(screen.getByText('Blog post done')).toBeInTheDocument();
  });
});
