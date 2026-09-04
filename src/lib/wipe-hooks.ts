/**
 * Wipe hooks (H-022 follow-up): in-memory stores that mirror SQLite rows
 * register a reset here, and `eraseLocalData` runs them all. The registry
 * has no imports on purpose — `maintenance.ts` must stay out of the store
 * graph (dynamic imports of the stores from there deadlocked bun's module
 * loader when two test files mocked the same modules).
 */
type WipeHook = () => void | Promise<void>;

const hooks = new Set<WipeHook>();

/** Registers a reset; returns the unregister function (tests). */
export function registerWipeHook(hook: WipeHook): () => void {
  hooks.add(hook);
  return () => {
    hooks.delete(hook);
  };
}

/** Runs every hook, fire-and-forget: a failing store must never block the wipe. */
export function runWipeHooks(): number {
  let ran = 0;
  for (const hook of hooks) {
    try {
      void Promise.resolve(hook()).catch(() => {});
      ran += 1;
    } catch {
      // Best-effort by contract.
    }
  }
  return ran;
}
