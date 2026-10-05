// Media key → bundled illustration frames. Kept out of `src/lib/media.ts` so
// the pure suites never load the generated asset module.

import { ILLUSTRATIONS, type IllustrationFrames } from '@/components/exercises/illustrations.generated';
import { illustrationSlug } from '@/lib/media';

export type { IllustrationFrames };

/** The three bundled frames a media key names, or null (no picture: silhouette / initials). */
export function illustrationFrames(key: string | null): IllustrationFrames | null {
  const slug = illustrationSlug(key);
  if (slug == null) return null;
  return ILLUSTRATIONS[slug] ?? null;
}
