// Exercise search (spec 15.3). Pure, no library.
// The SAME normalisation serves the search bar and the CSV import mapping
// (spec 15.3 d): "Bench Press (Barbell)" is normalised with `normalize()` and
// matched against the catalogue field `q`.

/** lowercase → strip diacritics → punctuation to spaces → collapse spaces */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export const tokens = (s: string) => normalize(s).split(' ').filter(Boolean);

/** Levenshtein distance with an early exit above `max`. */
export function levenshtein(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      if (curr[j]! < rowMin) rowMin = curr[j]!;
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]!;
  }
  return prev[b.length]!;
}

export interface Searchable {
  id: string;
  /** pre-normalised key: name fr + name en + aliases (built at build time for the catalogue) */
  q: string;
  /** optional: normalised exact variants (fr name | en name | each alias) joined by '|' */
  qx?: string;
}

/** Match tiers, best first (spec 15.3 c). 0 = no match. */
export const enum MatchTier {
  None = 0,
  Fuzzy = 1,
  Substring = 2,
  TokenPrefix = 3,
  /** the query IS the name or one of the aliases ("bench" → Développé couché, "squat" → Squat) */
  Variant = 4,
  Exact = 5,
}

export function matchTier(query: string, q: string, qx?: string): MatchTier {
  const nq = normalize(query);
  if (!nq) return MatchTier.None;
  if (nq === q) return MatchTier.Exact;
  if (qx && qx.split('|').includes(nq)) return MatchTier.Variant;
  const qTokens = q.split(' ');
  const queryTokens = nq.split(' ');
  // every query token must prefix some q token
  if (queryTokens.every((t) => qTokens.some((qt) => qt.startsWith(t)))) return MatchTier.TokenPrefix;
  if (q.includes(nq)) return MatchTier.Substring;
  // fuzzy: every query token of length ≥ 4 is within distance 2 of some q token
  const long = queryTokens.filter((t) => t.length >= 4);
  if (long.length && long.every((t) => qTokens.some((qt) => levenshtein(t, qt, 2) <= 2))) return MatchTier.Fuzzy;
  return MatchTier.None;
}

export interface RankOptions {
  /** usage count per id — "Fréquents" (spec 05.1) */
  frequency?: Record<string, number>;
  /** last used timestamp per id — "Récents" */
  recency?: Record<string, number>;
  /** ids of custom exercises: they rank before a catalogue homonym (spec 15.8) */
  customIds?: Set<string>;
  limit?: number;
}

/** Rank items for a query: tier desc → custom first → frequency desc → recency desc → shorter key (base movement) → q asc. */
export function search<T extends Searchable>(items: T[], query: string, opts: RankOptions = {}): T[] {
  const nq = normalize(query);
  const scored: { item: T; tier: MatchTier }[] = [];
  for (const item of items) {
    const tier = nq ? matchTier(nq, item.q, item.qx) : MatchTier.Exact;
    if (tier !== MatchTier.None) scored.push({ item, tier });
  }
  const freq = opts.frequency ?? {};
  const rec = opts.recency ?? {};
  const custom = opts.customIds ?? new Set<string>();
  scored.sort((a, b) => {
    if (b.tier !== a.tier) return b.tier - a.tier;
    const ca = custom.has(a.item.id) ? 1 : 0;
    const cb = custom.has(b.item.id) ? 1 : 0;
    if (cb !== ca) return cb - ca;
    const fa = freq[a.item.id] ?? 0;
    const fb = freq[b.item.id] ?? 0;
    if (fb !== fa) return fb - fa;
    const ra = rec[a.item.id] ?? 0;
    const rb = rec[b.item.id] ?? 0;
    if (rb !== ra) return rb - ra;
    if (a.item.q.length !== b.item.q.length) return a.item.q.length - b.item.q.length;
    return a.item.q.localeCompare(b.item.q);
  });
  const out = scored.map((s) => s.item);
  return opts.limit ? out.slice(0, opts.limit) : out;
}

/**
 * Import mapping (spec 15.3 d): returns the single confident match for a
 * foreign exercise name, or null when ambiguous / not found — the caller
 * then shows the manual resolution screen.
 */
export function autoMap<T extends Searchable>(items: T[], foreignName: string): T | null {
  const nq = normalize(foreignName);
  if (!nq) return null;
  const exact = items.filter((i) => i.q === nq || (i.qx ?? '').split('|').includes(nq));
  if (exact.length === 1) return exact[0]!;
  const ranked = search(items, nq, { limit: 3 });
  if (ranked.length === 0) return null;
  const best = ranked[0]!;
  const bestTier = matchTier(nq, best.q, best.qx);
  if (bestTier < MatchTier.TokenPrefix) return null;
  // ambiguous if the runner-up is in the same tier
  if (ranked[1] && matchTier(nq, ranked[1].q, ranked[1].qx) === bestTier) return null;
  return best;
}
