// Onboarding profile helpers (spec 01 §0.7 adapted — local only, ticket T-070).
// Pure: safe for bun tests (no React Native imports).

import { GLOW } from '@/theme/tokens';
import { isValidUsername, normalizeUsername } from './username';

/** Username rule shared by onboarding and profile edit (spec 01 §0.7). */
export function validateUsername(raw: string): boolean {
  return isValidUsername(raw);
}

export { normalizeUsername };

/** Soft URL check for the optional profile link (ticket G-040): empty is
 * valid (field optional); otherwise requires a dotted host, optional
 * scheme/path/port, no spaces. */
export function isValidProfileLink(raw: string): boolean {
  const v = raw.trim();
  if (v === '') return true;
  if (/\s/.test(v)) return false;
  return /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(v);
}
/** Two initials for the avatar tile: first chars of the first two
 * word/underscore segments, uppercased (spec 01 §0.7). */
export function profileInitials(name: string): string {
  const parts = name
    .trim()
    .split(/[\s_.\-]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    const chars = Array.from(parts[0] ?? '');
    return `${chars[0] ?? '?'}${chars[1] ?? ''}`.toUpperCase();
  }
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

const VEILS: readonly string[] = [GLOW.pink, GLOW.mauve, GLOW.periwinkle, GLOW.spearmint];

/** Deterministic avatar veil: a GLOW colour at 24 % opacity, picked from the
 * username hash (ticket T-070). Layered over `s2` in the onboarding tile. */
export function avatarVeil(username: string): string {
  const key = normalizeUsername(username);
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const glow = VEILS[hash % VEILS.length] ?? VEILS[0] ?? 'rgb(255,255,255)';
  const m = /rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/.exec(glow);
  if (!m) return 'rgba(255,255,255,0.24)';
  return `rgba(${m[1]},${m[2]},${m[3]},0.24)`;
}
