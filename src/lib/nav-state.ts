type NavState = { key?: string; type?: string; routes: { name: string; state?: unknown }[] };

/**
 * The stack that holds `(tabs)` and everything opened over it. It is not the
 * root state itself: expo-router wraps the app's stack in a `__root` route, so
 * the root has a single route and the real stack is one level down (seen on
 * the simulator: with the root state nothing was ever closed).
 */
export function stackAboveTabs(state: unknown): { key: string; routes: { name: string }[] } | undefined {
  let current = state as NavState | undefined;
  for (let depth = 0; current && depth < 4; depth++) {
    if (current.type === 'stack' && current.key && current.routes.some((r) => r.name === '(tabs)')) {
      return { key: current.key, routes: current.routes };
    }
    current = current.routes.find((r) => r.state != null)?.state as NavState | undefined;
  }
  return undefined;
}
