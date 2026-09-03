export function relativeDays(t: number, now: number = Date.now(), locale: 'fr' | 'en' = 'fr'): string {
  const diff = now - t;
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return locale === 'fr' ? "aujourd'hui" : 'today';
  if (days === 1) return locale === 'fr' ? 'hier' : 'yesterday';
  if (days < 7) return locale === 'fr' ? `il y a ${days} j` : `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return locale === 'fr' ? `il y a ${weeks} sem.` : `${weeks} weeks ago`;
}

export function relativeAgo(t: number, now: number = Date.now(), locale: 'fr' | 'en' = 'fr'): string {
  const diff = now - t;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return locale === 'fr' ? "à l'instant" : 'just now';
  if (minutes < 60) return locale === 'fr' ? `il y a ${minutes} min` : `${minutes} min ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return locale === 'fr' ? `il y a ${hours} h` : `${hours} h ago`;
  return relativeDays(t, now, locale);
}
