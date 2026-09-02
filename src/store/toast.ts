import { create } from 'zustand';
import { toast as sonnerToast } from 'sonner-native';

export interface ToastAction {
  label: string;
  onPress: () => void;
}
export interface ToastItem {
  id: string;
  message: string;
  action?: ToastAction;
  durationMs: number;
}

interface ToastState {
  current: ToastItem | null;
  showToast: (opts: { message: string; action?: ToastAction; durationMs?: number }) => void;
  dismiss: () => void;
}

let toastTimeout: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  showToast: ({ message, action, durationMs }) => {
    const duration = durationMs ?? (action ? 5000 : 2500);
    if (toastTimeout) clearTimeout(toastTimeout);
    const id = Math.random().toString(36).slice(2);
    set({ current: { id, message, action, durationMs: duration } });
    toastTimeout = setTimeout(() => {
      if (get().current?.id === id) set({ current: null });
    }, duration);
    if (action) {
      sonnerToast(message, {
        duration,
        action: { label: action.label, onClick: action.onPress },
      });
    } else {
      sonnerToast(message, { duration });
    }
  },
  dismiss: () => {
    if (toastTimeout) clearTimeout(toastTimeout);
    set({ current: null });
  },
}));

export function showToast(opts: { message: string; action?: ToastAction; durationMs?: number }) {
  useToastStore.getState().showToast(opts);
}
