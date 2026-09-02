import { create } from 'zustand';

type PendingKind = 'notifications' | 'health' | 'photos' | null;

interface PermState {
  pending: PendingKind;
  resolver: ((granted: boolean) => void) | null;
  request: (kind: PendingKind) => Promise<boolean>;
  resolve: (granted: boolean) => void;
}

export const usePermissionsStore = create<PermState>((set, get) => ({
  pending: null,
  resolver: null,
  request: (kind) =>
    new Promise<boolean>((resolve) => {
      set({ pending: kind, resolver: resolve });
    }),
  resolve: (granted) => {
    const r = get().resolver;
    if (r) r(granted);
    set({ pending: null, resolver: null });
  },
}));

export async function askNotificationsWithExplainer(): Promise<boolean> {
  return usePermissionsStore.getState().request('notifications');
}
