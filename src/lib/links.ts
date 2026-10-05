// Deep-link redirect table (spec 00 §5, specs 04 §4.5 + 16 §16.9, ticket T-112).
// Pure: every `prset://` (and future `https://prset.app/`) link the app
// produces or receives maps to one `AppLink`, then to an expo-router `Href`.
// expo-router maps URL paths to files under `src/app`, but the logical
// screens live elsewhere — so links resolve through this table instead of
// moving screens. No native imports: `bun test` runs this module directly.

import type { Href } from 'expo-router';

export type AppLink =
  | { kind: 'workout'; id: string }
  | { kind: 'routine'; id: string }
  | { kind: 'routine-import'; file?: string; data?: string }
  | { kind: 'strava-callback'; code?: string; scope?: string; error?: string }
  | { kind: 'unknown'; url: string };

const UNIVERSAL_HOSTS = new Set(['prset.app', 'www.prset.app']);

/** Canonical repo URL (spec 08 S9: source, issues, legal placeholders). */
export const REPO_URL = 'https://github.com/medmdime/PRSET';

/** Exercise illustrations (assets/exercises): their source, the artwork they derive from, their licence. */
export const ILLUSTRATIONS_URL = 'https://github.com/bryllim/workout-guide';
export const ILLUSTRATIONS_ORIGIN_URL = 'https://github.com/everkinetic/data';
export const ILLUSTRATIONS_LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';

/** Store pages used as the `expo-store-review` fallback (spec 08 S9). */
export const STORE_URL_IOS = 'https://apps.apple.com/search?term=PRSET';
export const STORE_URL_ANDROID = 'https://play.google.com/store/apps/details?id=app.prset.mobile';

function segmentsOf(pathname: string): string[] {
  return pathname
    .split('/')
    .filter((s) => s.length > 0)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
}

function stravaLink(search: URLSearchParams): AppLink {
  // Denied at Strava redirects without `code` (error=access_denied): still a
  // strava-callback so the hook lands back on Intégrations silently.
  const link: AppLink = { kind: 'strava-callback' };
  const code = search.get('code');
  const scope = search.get('scope');
  const error = search.get('error');
  if (code) link.code = code;
  if (scope) link.scope = scope;
  if (error) link.error = error;
  return link;
}

/** Map path segments after the resource word to an `AppLink` (or unknown). */
function fromSegments(resource: string, segments: string[], search: URLSearchParams, raw: string): AppLink {
  if (resource === 'workout' && segments[0]) return { kind: 'workout', id: segments[0] };
  if (resource === 'routine') {
    if (segments[0] === 'import') {
      // Small routines travel inline as base64url (`?d=…`, T-034); files and
      // large routines travel as a `.prset-routine.json` URI (`?file=…`).
      const data = search.get('d');
      if (data) return { kind: 'routine-import', data };
      const file = search.get('file');
      // `prset://user/…` was removed from the spec (00 §5): unknown.
      return file ? { kind: 'routine-import', file } : { kind: 'unknown', url: raw };
    }
    if (segments[0]) return { kind: 'routine', id: segments[0] };
  }
  if (resource === 'localhost' && segments[0] === 'strava') return stravaLink(search);
  return { kind: 'unknown', url: raw };
}

/**
 * Parse any URL the OS may hand the app. Handles `prset://…`,
 * `https://prset.app/…` (future universal links) and `file://`
 * `*.prset-routine.json` files. Anything else is `unknown`.
 */
export function parseAppLink(url: string): AppLink {
  const raw = url.trim();
  if (!raw) return { kind: 'unknown', url };
  if (/^file:/i.test(raw) && /\.prset-routine\.json([?#]|$)/i.test(raw)) {
    return { kind: 'routine-import', file: raw };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { kind: 'unknown', url };
  }
  const scheme = parsed.protocol.toLowerCase();
  if (scheme === 'prset:') {
    const host = parsed.hostname.toLowerCase();
    const segments = segmentsOf(parsed.pathname);
    if (host) return fromSegments(host, segments, parsed.searchParams, raw);
    // Tolerate `prset:///workout/<id>` (empty host): the resource word is the
    // first path segment instead.
    if (segments.length > 0) return fromSegments(segments[0] ?? '', segments.slice(1), parsed.searchParams, raw);
    return { kind: 'unknown', url: raw };
  }
  if ((scheme === 'https:' || scheme === 'http:') && UNIVERSAL_HOSTS.has(parsed.hostname.toLowerCase())) {
    if (/\.prset-routine\.json([?#]|$)/i.test(parsed.pathname)) return { kind: 'routine-import', file: raw };
    const segments = segmentsOf(parsed.pathname);
    if (segments.length > 0) return fromSegments(segments[0] ?? '', segments.slice(1), parsed.searchParams, raw);
  }
  return { kind: 'unknown', url: raw };
}

/**
 * Build the canonical `prset://` URL for a link (the inverse of
 * `parseAppLink`). Pure string building: `expo-linking` `createURL(path)`
 * returns the same `prset://…` form while the scheme is `prset`.
 */
export function buildLink(link: AppLink): string {
  switch (link.kind) {
    case 'workout':
      return `prset://workout/${encodeURIComponent(link.id)}`;
    case 'routine':
      return `prset://routine/${encodeURIComponent(link.id)}`;
    case 'routine-import':
      if (link.data) return `prset://routine/import?d=${link.data}`;
      return `prset://routine/import?file=${encodeURIComponent(link.file ?? '')}`;
    case 'strava-callback': {
      const params = new URLSearchParams();
      if (link.code) params.set('code', link.code);
      if (link.scope) params.set('scope', link.scope);
      if (link.error) params.set('error', link.error);
      const query = params.toString();
      return query ? `prset://localhost/strava?${query}` : 'prset://localhost/strava';
    }
    case 'unknown':
      return link.url;
  }
}

/**
 * The expo-router href for a link. `null` means "no screen": the caller shows
 * `links.unknown` and goes to the Séance tab.
 */
export function routeFor(link: AppLink): Href | null {
  switch (link.kind) {
    case 'workout':
      return `/workout/${link.id}`;
    case 'routine':
      return `/routine/${link.id}`;
    case 'routine-import':
      if (link.data) return `/routine/import?d=${link.data}`;
      return `/routine/import?fileUri=${encodeURIComponent(link.file ?? '')}`;
    case 'strava-callback': {
      const params = new URLSearchParams();
      if (link.code) params.set('code', link.code);
      if (link.scope) params.set('scope', link.scope);
      if (link.error) params.set('error', link.error);
      const query = params.toString();
      return query ? `/localhost/strava?${query}` : '/localhost/strava';
    }
    case 'unknown':
      return null;
  }
}

/**
 * A link may only navigate once the DB gate is ready and onboarding is done;
 * before that the hook stashes it and replays it after `done` (T-112 §2).
 */
export function shouldStashLink(dbReady: boolean, onboardingDone: boolean): boolean {
  return !dbReady || !onboardingDone;
}
