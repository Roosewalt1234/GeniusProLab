import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/host-api', () => ({
  hostApiFetch: vi.fn(),
}));

import { hostApiFetch } from '@/lib/host-api';
import { useAppModeStore } from '@/stores/app-mode';

describe('useAppModeStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAppModeStore.setState({ mode: 'solo', loading: false });
  });

  it('starts in solo mode', () => {
    expect(useAppModeStore.getState().mode).toBe('solo');
    expect(useAppModeStore.getState().isBusinessMode).toBe(false);
  });

  it('init() fetches mode from API and sets it', async () => {
    vi.mocked(hostApiFetch).mockResolvedValueOnce({ ok: true, json: { mode: 'business' } });
    await useAppModeStore.getState().init();
    expect(useAppModeStore.getState().mode).toBe('business');
    expect(useAppModeStore.getState().isBusinessMode).toBe(true);
  });

  it('setMode() calls API and updates local state', async () => {
    vi.mocked(hostApiFetch).mockResolvedValueOnce({ ok: true, json: { ok: true, mode: 'business' } });
    await useAppModeStore.getState().setMode('business');
    expect(vi.mocked(hostApiFetch)).toHaveBeenCalledWith('/api/app-mode', {
      method: 'PUT',
      body: JSON.stringify({ mode: 'business' }),
    });
    expect(useAppModeStore.getState().mode).toBe('business');
  });
});
