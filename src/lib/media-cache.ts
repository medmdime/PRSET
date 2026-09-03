// Media cache clearing (spec 09 › Données › "Vider le cache local (médias)").
// Frees the expo-image disk + memory caches without touching any workout data.
// The backend is injected so bun tests can pass a fake (expo-image is native).

export interface MediaCacheBackend {
  clearDiskCache(): Promise<unknown>;
  clearMemoryCache(): Promise<unknown>;
}

async function defaultBackend(): Promise<MediaCacheBackend> {
  const mod = (await import('expo-image')) as unknown as { Image: MediaCacheBackend };
  return mod.Image;
}

/** Clear the image cache; never reads or writes SQLite. Returns nothing. */
export async function clearMediaCache(backend?: MediaCacheBackend): Promise<void> {
  const b = backend ?? (await defaultBackend());
  await b.clearDiskCache();
  await b.clearMemoryCache();
}
