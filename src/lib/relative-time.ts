export function relativeDays(t: number, now: number = Date.now(), locale: 'fr' | 'en' = 'fr'): string {
  const diff = now - t;
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return locale === 'fr' ? "aujourd'hui" : 'today';
  if (days === 1) return locale === 'fr' ? 'hier' : 'yesterday';
  if (days < 7) return locale === 'fr' ? `il y a ${days} j` : `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return locale === 'fr' ? `il y a ${weeks} sem.` : `${weeks} weeks ago`;
}
