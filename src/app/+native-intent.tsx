// System-path redirect (G-063, expo-router `+native-intent`): every incoming
// `prset://…` URL maps through the deep-link table (`parseAppLink`/`routeFor`)
// so a cold-start link lands on the right route. Unknown paths return
// unchanged so expo-router resolves them or shows `+not-found`. Never throws:
// a bad URL must not crash the launch.

import { parseAppLink, routeFor } from '@/lib/links';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string | null {
  try {
    const link = parseAppLink(path);
    if (!link) return path;
    const href = routeFor(link);
    if (typeof href === 'string') return href;
    // `routeFor` returns null for unknown links (or a non-string href):
    // leave the path for expo-router (or `+not-found`) to resolve.
    return path;
  } catch {
    return path;
  }
}
