// Dashboard card registry (T-054). Order, ids and i18n title keys.
// The persisted layout lives in `src/store/settings.ts` (`dashboardLayout`).

import type { DashboardCardId } from '@/store/settings';
import { DEFAULT_DASHBOARD_ORDER } from '@/store/settings';

export type { DashboardCardId };
export { DEFAULT_DASHBOARD_ORDER };

/** i18n key of a card's title (`dashboard.cards.<id>`). */
export function cardTitleKey(id: DashboardCardId): string {
  return `dashboard.cards.${id}`;
}

/** Number of weekly buckets a period shows; `null` for 'all' (since first workout). */
export function periodWeeksFor(period: '8S' | '3M' | '6M' | '1A' | 'all'): number | null {
  switch (period) {
    case '8S':
      return 8;
    case '3M':
      return 13;
    case '6M':
      return 26;
    case '1A':
      return 52;
    case 'all':
      return null;
  }
}

/** Move `id` one step in `order` (reorder mode). Returns a new array. */
export function moveInList(order: DashboardCardId[], id: DashboardCardId, dir: -1 | 1): DashboardCardId[] {
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const next = [...order];
  const [removed] = next.splice(i, 1);
  next.splice(j, 0, removed!);
  return next;
}
