// Lazy photo display (ticket T-083): shows the local JPEG when it exists,
// else a veil placeholder with a small cloud icon while `ensureLocalPhoto`
// downloads the binary from Drive in the background (shared in-flight per
// row, so a gallery of the same photo fires one download).

import { File } from 'expo-file-system';
import { Image, type ImageContentFit, type ImageStyle } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleSheet, type StyleProp, View } from 'react-native';

import { ensureLocalPhoto, type PhotoTable } from '@/sync/photos';
import { useTheme } from '@/theme/ThemeProvider';

import { IconCloud } from './icons';

/** Synchronous local check (no IO beyond a stat); never throws. */
function localExists(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

export function SyncedImage({
  table,
  id,
  uri,
  style,
  contentFit = 'cover',
}: {
  table: PhotoTable;
  id: string;
  uri: string;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
}) {
  const { c } = useTheme();
  const key = `${table}:${id}`;
  const [fetched, setFetched] = useState<{ key: string; uri: string } | null>(null);

  useEffect(() => {
    if (localExists(uri)) return;
    let cancelled = false;
    void ensureLocalPhoto(table, id).then((next) => {
      if (!cancelled && next) setFetched({ key, uri: next });
    });
    return () => {
      cancelled = true;
    };
  }, [table, id, uri, key]);

  const shown = localExists(uri) ? uri : fetched?.key === key ? (fetched?.uri ?? null) : null;
  if (shown) {
    return <Image source={{ uri: shown }} style={style} contentFit={contentFit} cachePolicy="disk" />;
  }
  return (
    <View style={[styles.placeholder, { backgroundColor: c.s1, borderColor: c.edge }, style]}>
      <IconCloud size={20} color={c.t3} />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
});
