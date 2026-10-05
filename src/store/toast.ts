// The app's one way to show a toast. ~60 call sites use `showToast`; none of
// them knows what draws it.
//
// The drawing is sonner-native's (owner decision 2026-10-05, docs/STACK.md).
// This module stays free of React Native so the pure suites that reach it
// through a hook or a repository helper keep running under `bun test`: the
// kit component (`src/components/ui/Toast.tsx`) registers itself here as the
// presenter when the root layout loads it.

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  message: string;
  action?: ToastAction;
  durationMs?: number;
}

export interface ToastItem {
  id: string;
  message: string;
  action?: ToastAction;
  durationMs: number;
}

export interface ToastPresenter {
  show: (item: ToastItem) => void;
  dismiss: (id: string) => void;
}

/**
 * One slot for the whole app: a new toast replaces the one on screen in place
 * instead of stacking under it (deleting five sets in a row shows one
 * "Série supprimée", with the undo of the last one).
 */
export const TOAST_ID = 'app-toast';

/** Long enough to read a sentence; an undo stays longer because it has to be reached. */
export const TOAST_DURATION_MS = 3000;
export const TOAST_ACTION_DURATION_MS = 5000;

let presenter: ToastPresenter | null = null;

/** Called once by the kit Toast module. Passing `null` detaches it (tests). */
export function setToastPresenter(next: ToastPresenter | null) {
  presenter = next;
}

export function toastItem({ message, action, durationMs }: ToastOptions): ToastItem {
  return { id: TOAST_ID, message, action, durationMs: durationMs ?? (action ? TOAST_ACTION_DURATION_MS : TOAST_DURATION_MS) };
}

export function showToast(opts: ToastOptions) {
  presenter?.show(toastItem(opts));
}

export function dismissToast() {
  presenter?.dismiss(TOAST_ID);
}

/**
 * What the action button of a toast does: the toast leaves first, then the
 * action runs — so an action that shows a toast of its own ("Annulé") is not
 * closed by the dismissal of the one it came from.
 */
export function runToastAction(item: ToastItem) {
  presenter?.dismiss(item.id);
  item.action?.onPress();
}
