import { create } from 'zustand';

export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  // G-068: onPress is optional — callers that resolve via the return value
  // (e.g. UnvalidatedSetsDialog) pass no handler.
  secondary?: { label: string; onPress?: () => void };
}

interface DialogState {
  current: (ConfirmOptions & { resolve: (v: boolean | 'secondary') => void }) | null;
  confirm: (opts: ConfirmOptions) => Promise<boolean | 'secondary'>;
  resolve: (v: boolean | 'secondary') => void;
  dismiss: () => void;
}

export const useDialogStore = create<DialogState>((set, get) => ({
  current: null,
  confirm: (opts) =>
    new Promise<boolean | 'secondary'>((resolve) => {
      set({ current: { ...opts, resolve } });
    }),
  resolve: (v) => {
    const cur = get().current;
    if (cur) cur.resolve(v);
    set({ current: null });
  },
  dismiss: () => {
    const cur = get().current;
    if (cur) cur.resolve(false);
    set({ current: null });
  },
}));

export function confirm(opts: ConfirmOptions): Promise<boolean | 'secondary'> {
  return useDialogStore.getState().confirm(opts);
}
