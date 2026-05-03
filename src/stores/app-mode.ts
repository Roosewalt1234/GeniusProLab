/**
 * App Mode Store
 * Tracks whether the app is in Solo or Business mode.
 * Syncs with the main process via /api/app-mode.
 */
import { create } from 'zustand';
import { hostApiFetch } from '@/lib/host-api';

type AppMode = 'solo' | 'business';

interface AppModeState {
  mode: AppMode;
  loading: boolean;
  isBusinessMode: boolean;
  init: () => Promise<void>;
  setMode: (mode: AppMode) => Promise<void>;
}

function withDerived(mode: AppMode) {
  return { mode, isBusinessMode: mode === 'business' };
}

export const useAppModeStore = create<AppModeState>((set) => ({
  ...withDerived('solo'),
  loading: false,

  async init() {
    set({ loading: true });
    try {
      const res = await hostApiFetch('/api/app-mode', { method: 'GET' });
      if (res.ok && res.json && typeof (res.json as { mode?: string }).mode === 'string') {
        const mode = (res.json as { mode: AppMode }).mode;
        set({ ...withDerived(mode), loading: false });
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },

  async setMode(mode: AppMode) {
    set({ loading: true });
    try {
      await hostApiFetch('/api/app-mode', {
        method: 'PUT',
        body: JSON.stringify({ mode }),
      });
      set({ ...withDerived(mode), loading: false });
    } catch {
      set({ loading: false });
    }
  },
}));
