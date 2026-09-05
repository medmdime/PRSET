// Progress-photo grouping and comparator helpers (spec 07.4, T-061). Pure.

import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { daysBetween } from '@/domain/streak';
import type { PhotoPose } from '@/domain/enums';

export interface PhotoLike {
  id: string;
  takenAt: number;
  pose: PhotoPose;
  weightKg: number | null;
}

export interface PhotoMonthSection<T extends PhotoLike> {
  key: string;
  title: string;
  data: T[];
}

export type AppLocale = 'fr' | 'en';

/** Group photos by calendar month, newest month first, photos newest first. */
export function groupPhotosByMonth<T extends PhotoLike>(photos: readonly T[], locale: AppLocale = 'fr'): PhotoMonthSection<T>[] {
  const sorted = [...photos].sort((a, b) => b.takenAt - a.takenAt);
  const sections: PhotoMonthSection<T>[] = [];
  const index = new Map<string, PhotoMonthSection<T>>();
  for (const p of sorted) {
    const d = new Date(p.takenAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let section = index.get(key);
    if (!section) {
      section = { key, title: format(d, 'MMMM yyyy', { locale: locale === 'en' ? enUS : fr }), data: [] };
      index.set(key, section);
      sections.push(section);
    }
    section.data.push(p);
  }
  return sections;
}

/** Comparator order: the older photo is always left (A). */
export function orderForCompare<T extends PhotoLike>(a: T, b: T): [T, T] {
  return a.takenAt <= b.takenAt ? [a, b] : [b, a];
}

export interface CompareDelta {
  deltaKg: number | null;
  days: number;
}

/** Weight delta (newer − older, null when a weigh-in is missing) and day span. */
export function compareDelta<T extends PhotoLike>(older: T, newer: T): CompareDelta {
  return {
    deltaKg: older.weightKg != null && newer.weightKg != null ? newer.weightKg - older.weightKg : null,
    days: Math.abs(daysBetween(older.takenAt, newer.takenAt)),
  };
}

/** Clamp the comparator slider to the container width. */
export function clampSlider(x: number, width: number): number {
  'worklet';
  if (!(width > 0)) return 0;
  return Math.min(width, Math.max(0, x));
}

/** Damped overshoot for the comparator divider (spec 07 §B7): past an edge the finger keeps a fraction of the travel; release snaps back to the clamp with `spring('ui')`. */
export function rubberBandSlider(x: number, width: number, factor = 0.35): number {
  'worklet';
  if (!(width > 0)) return 0;
  if (x < 0) return x * factor;
  if (x > width) return width + (x - width) * factor;
  return x;
}

/** One-letter pose chip for the B5 grid tile (spec 07.5: F / P / D). */
export function poseShortLabel(pose: PhotoPose): 'F' | 'P' | 'D' {
  return pose === 'front' ? 'F' : pose === 'side' ? 'P' : 'D';
}
