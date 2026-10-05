import { afterEach, describe, expect, test } from 'bun:test';

import { TOAST_ACTION_DURATION_MS, TOAST_DURATION_MS, TOAST_ID, dismissToast, runToastAction, setToastPresenter, showToast, toastItem, type ToastItem } from './toast';

function record() {
  const calls: string[] = [];
  const shown: ToastItem[] = [];
  setToastPresenter({
    show: (item) => {
      shown.push(item);
      calls.push(`show:${item.message}`);
    },
    dismiss: (id) => calls.push(`dismiss:${id}`),
  });
  return { calls, shown };
}

afterEach(() => setToastPresenter(null));

describe('toastItem', () => {
  test('a plain message uses the short duration', () => {
    expect(toastItem({ message: 'Saved' })).toEqual({ id: TOAST_ID, message: 'Saved', action: undefined, durationMs: TOAST_DURATION_MS });
  });

  test('an action keeps the toast longer', () => {
    const action = { label: 'Undo', onPress: () => {} };
    expect(toastItem({ message: 'Set deleted', action }).durationMs).toBe(TOAST_ACTION_DURATION_MS);
  });

  test('an explicit duration wins', () => {
    expect(toastItem({ message: 'Imported', durationMs: 4000 }).durationMs).toBe(4000);
    expect(toastItem({ message: 'Deleted', durationMs: 7000, action: { label: 'Undo', onPress: () => {} } }).durationMs).toBe(7000);
  });
});

describe('showToast', () => {
  test('does nothing without a presenter', () => {
    expect(() => showToast({ message: 'Nobody listens' })).not.toThrow();
    expect(() => dismissToast()).not.toThrow();
  });

  test('every toast goes to the same slot, so a repeat replaces the previous one', () => {
    const { shown } = record();
    showToast({ message: 'Set deleted' });
    showToast({ message: 'Set deleted' });
    showToast({ message: 'Exercise removed' });
    expect(shown.map((item) => item.id)).toEqual([TOAST_ID, TOAST_ID, TOAST_ID]);
  });

  test('dismissToast closes that slot', () => {
    const { calls } = record();
    dismissToast();
    expect(calls).toEqual([`dismiss:${TOAST_ID}`]);
  });
});

describe('runToastAction', () => {
  test('closes the toast before running the action, so a toast shown by the action survives', () => {
    const { calls } = record();
    const item = toastItem({ message: 'Set deleted', action: { label: 'Undo', onPress: () => showToast({ message: 'Restored' }) } });
    runToastAction(item);
    expect(calls).toEqual([`dismiss:${TOAST_ID}`, 'show:Restored']);
  });
});
