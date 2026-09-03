// Local profile handle rules (spec 01 §0.7, ticket T-053): 3–20 chars [a-z0-9_], no availability check.

/** Lowercases and trims a raw username input (spec 01 §0.7). */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/** True when the handle is 3–20 chars of [a-z0-9_] (spec 01 §0.7). */
export function isValidUsername(raw: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(normalizeUsername(raw));
}
