// Progress-photo picking (spec 07.4, T-061): explanation sheet before the
// system prompt (T-005 pattern), camera or library, EXIF date pre-fill.

import type { TFunction } from 'i18next';

import { confirm } from '@/store/dialog';

/** EXIF `DateTimeOriginal` ("2026:09:02 10:24:00") → epoch ms, clamped to now. */
export function exifMs(exif: Record<string, unknown> | null | undefined): number | null {
  const raw = exif?.['DateTimeOriginal'];
  if (typeof raw !== 'string') return null;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(raw);
  if (!m) return null;
  const ms = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? '0')).getTime();
  if (!Number.isFinite(ms)) return null;
  return Math.min(ms, Date.now());
}

export interface PickedProgressPhoto {
  uri: string;
  takenAt: number;
}

/** Explanation-first permission, then camera/library pick. Null when cancelled or denied. */
export async function pickProgressPhoto(fromCamera: boolean, t: TFunction): Promise<PickedProgressPhoto | null> {
  const picker = await import('expo-image-picker');
  const current = fromCamera ? await picker.getCameraPermissionsAsync() : await picker.getMediaLibraryPermissionsAsync();
  if (current.status !== 'granted') {
    const ok = await confirm({
      title: t('permissions.photos.title'),
      body: t('permissions.photos.body'),
      confirmLabel: t('permissions.photos.cta'),
      cancelLabel: t('common.later'),
    });
    if (!ok) return null;
    const req = fromCamera ? await picker.requestCameraPermissionsAsync() : await picker.requestMediaLibraryPermissionsAsync();
    if (req.status !== 'granted') return null;
  }
  const res = fromCamera
    ? await picker.launchCameraAsync({ quality: 0.8, exif: true })
    : await picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: true });
  if (res.canceled) return null;
  const asset = res.assets[0];
  if (!asset) return null;
  return { uri: asset.uri, takenAt: exifMs(asset.exif as Record<string, unknown> | null | undefined) ?? Date.now() };
}
