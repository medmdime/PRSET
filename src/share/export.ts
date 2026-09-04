// Share-image export pipeline (spec 03 §3.11, ticket T-023).
// Rendering choice: react-native-view-shot captures the ShareCard view
// (preview and export render the same component — no Skia text layout to
// duplicate). See Notes in T-023 for why Skia offscreen was not used.

import type { RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

/** Capture the share card view as a full-resolution PNG tmpfile, optionally resized (e.g. the 1080x1350 photo export). */
export async function captureShareImage(ref: RefObject<View | null>, size?: { width: number; height: number }): Promise<string> {
  return captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', ...(size ?? {}) });
}

/** Save to the photo library (add-only permission); 'denied' → link to settings. */
export async function saveShareImage(uri: string): Promise<'saved' | 'denied'> {
  const perm = await MediaLibrary.requestPermissionsAsync(true);
  if (perm.status !== 'granted') return 'denied';
  await MediaLibrary.saveToLibraryAsync(uri);
  return 'saved';
}

/** Open the system share sheet with the PNG (the primary path). */
export async function shareImage(uri: string, dialogTitle: string): Promise<void> {
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle });
}
