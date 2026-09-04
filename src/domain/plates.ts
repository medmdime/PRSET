// Plate calculator (spec 03.6 / 13.9). Pure.
//
// Inventory = number of PAIRS available per plate weight (spec 09 › Barre & plaques).
// Result is per side. Greedy from the heaviest plate is optimal here because
// every plate weight in a real inventory divides the ones above it.

export interface PlateInventoryItem {
  kg: number;
  /** pairs available */
  pairs: number;
}

export const DEFAULT_INVENTORY: PlateInventoryItem[] = [
  { kg: 25, pairs: 2 },
  { kg: 20, pairs: 2 },
  { kg: 15, pairs: 2 },
  { kg: 10, pairs: 2 },
  { kg: 5, pairs: 2 },
  { kg: 2.5, pairs: 2 },
  { kg: 1.25, pairs: 2 },
];

export const DEFAULT_BAR_KG = 20;

export interface PlateResult {
  /** plates on ONE side, heaviest first, e.g. [25, 15] */
  perSide: number[];
  /** total weight actually loaded (bar + 2 × per side) */
  loadedKg: number;
  /** target − loaded (0 when exact) */
  remainderKg: number;
  /** true when the target cannot be reached exactly with the inventory */
  unreachable: boolean;
}

const EPS = 1e-6;

export function computePlates(targetKg: number, barKg: number = DEFAULT_BAR_KG, inventory: PlateInventoryItem[] = DEFAULT_INVENTORY): PlateResult {
  const perSideTarget = Math.max(0, (targetKg - barKg) / 2);
  let remaining = perSideTarget;
  const perSide: number[] = [];
  const sorted = [...inventory].filter((p) => p.pairs > 0 && p.kg > 0).sort((a, b) => b.kg - a.kg);
  for (const plate of sorted) {
    let n = 0;
    while (n < plate.pairs && remaining + EPS >= plate.kg) {
      perSide.push(plate.kg);
      remaining -= plate.kg;
      n++;
    }
  }
  const loadedSide = perSide.reduce((a, b) => a + b, 0);
  const loadedKg = barKg + 2 * loadedSide;
  const remainderKg = Math.round((targetKg - loadedKg) * 1000) / 1000;
  return { perSide, loadedKg, remainderKg, unreachable: Math.abs(remainderKg) > EPS };
}

/** Group per-side plates for the text line "1 × 25 · 1 × 15" (spec 13.9). */
export function groupPlates(perSide: number[]): { kg: number; count: number }[] {
  const out: { kg: number; count: number }[] = [];
  for (const kg of perSide) {
    const last = out[out.length - 1];
    if (last && last.kg === kg) last.count++;
    else out.push({ kg, count: 1 });
  }
  return out;
}

/** Smallest loadable increment given the inventory (2 × lightest plate). */
export const smallestIncrementKg = (inventory: PlateInventoryItem[] = DEFAULT_INVENTORY) => {
  const usable = inventory.filter((p) => p.pairs > 0).map((p) => p.kg);
  return usable.length ? 2 * Math.min(...usable) : 0;
};

export function resolveBarKg(prefsBar: number | null | undefined, catalogueBar: number | null | undefined, settingsBar: number): number {
  if (prefsBar != null) return prefsBar;
  if (catalogueBar != null) return catalogueBar;
  return settingsBar;
}

/** Bar picker option for a resolved bar weight (spec 03.6): 20 / 15 / 10, else custom. */
export function barOptionKey(barKg: number): '20' | '15' | '10' | 'custom' {
  if (barKg === 20) return '20';
  if (barKg === 15) return '15';
  if (barKg === 10) return '10';
  return 'custom';
}

export function closestReachable(targetKg: number, barKg: number, inventory: PlateInventoryItem[] = DEFAULT_INVENTORY): number {
  return computePlates(targetKg, barKg, inventory).loadedKg;
}
