import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/stores/app-mode', () => ({
  useAppModeStore: vi.fn(),
}));
vi.mock('@/stores/settings', () => ({
  useSettingsStore: vi.fn(),
}));
vi.mock('@/stores/gateway', () => ({
  useGatewayStore: vi.fn(() => ({ status: { state: 'running' } })),
}));
vi.mock('@/stores/chat', () => ({
  useChatStore: vi.fn(() => ({ sessions: [], activeSessionId: null })),
}));
vi.mock('@/stores/agents', () => ({
  useAgentsStore: vi.fn(() => ({ agents: [] })),
}));
vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn(),
}));
vi.mock('@/assets/logo.svg', () => ({ default: 'logo.svg' }));

import { useAppModeStore } from '@/stores/app-mode';
import { useSettingsStore } from '@/stores/settings';
import { Sidebar } from '@/components/layout/Sidebar';

const soloMode = {
  mode: 'solo' as const,
  isBusinessMode: false,
  loading: false,
  init: vi.fn(),
  setMode: vi.fn(),
};

const businessMode = {
  mode: 'business' as const,
  isBusinessMode: true,
  loading: false,
  init: vi.fn(),
  setMode: vi.fn(),
};

const collapsedSettings = {
  sidebarCollapsed: false,
  setSidebarCollapsed: vi.fn(),
};

describe('Sidebar', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders dashboard nav item in solo mode', () => {
    vi.mocked(useAppModeStore).mockReturnValue(soloMode);
    vi.mocked(useSettingsStore).mockReturnValue(collapsedSettings as never);
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByTestId('nav-dashboard')).toBeInTheDocument();
  });

  it('does not render business nav items in solo mode', () => {
    vi.mocked(useAppModeStore).mockReturnValue(soloMode);
    vi.mocked(useSettingsStore).mockReturnValue(collapsedSettings as never);
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.queryByTestId('nav-goals')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-tasks')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-org-chart')).not.toBeInTheDocument();
  });

  it('renders business nav items when mode is business', () => {
    vi.mocked(useAppModeStore).mockReturnValue(businessMode);
    vi.mocked(useSettingsStore).mockReturnValue(collapsedSettings as never);
    render(<MemoryRouter><Sidebar /></MemoryRouter>);
    expect(screen.getByTestId('nav-goals')).toBeInTheDocument();
    expect(screen.getByTestId('nav-tasks')).toBeInTheDocument();
    expect(screen.getByTestId('nav-org-chart')).toBeInTheDocument();
    expect(screen.getByTestId('nav-budget')).toBeInTheDocument();
  });
});
