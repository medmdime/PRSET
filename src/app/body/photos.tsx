// B5 progress-photos gallery (spec 07.5, T-061): private chronological grid
// grouped by month, pose filter, long-press selection of 2 → comparator.

import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { PhotoTile } from '@/components/body/PhotoTile';
import { PhotoViewer } from '@/components/body/PhotoViewer';
import { ProgressPhotoSheet, type ProgressPhotoSheetHandle } from '@/components/body/ProgressPhotoSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { IconPlus } from '@/components/ui/icons';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { db } from '@/db/client';
import { progressPhotos, type ProgressPhoto } from '@/db/schema';
import { PHOTO_POSES, type PhotoPose } from '@/domain/enums';
import { groupPhotosByMonth } from '@/domain/photos';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { screenMargin, space } from '@/theme/tokens';

type Filter = 'all' | PhotoPose;

interface PhotoRow {
  key: string;
  photos: (ProgressPhoto | null)[];
}

/** Split a month section into rows of 3 tiles for the SectionList. */
function toRows(photos: ProgressPhoto[]): PhotoRow[] {
  const rows: PhotoRow[] = [];
  for (let i = 0; i < photos.length; i += 3) {
    const chunk: (ProgressPhoto | null)[] = photos.slice(i, i + 3);
    while (chunk.length < 3) chunk.push(null);
    rows.push({ key: chunk.map((p) => p?.id ?? 'empty').join('|'), photos: chunk });
  }
  return rows;
}

export default function ProgressPhotosScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const { c } = useTheme();
  const weightUnit = useSettings((s) => s.weightUnit);
  const bottomInset = useBottomInset();
  const sheetRef = useRef<ProgressPhotoSheetHandle>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);

  const { data } = useLiveQuery(db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)));
  const all = useMemo(() => [...((data ?? []) as ProgressPhoto[])].sort((a, b) => b.takenAt - a.takenAt), [data]);
  const filtered = useMemo(() => (filter === 'all' ? all : all.filter((p) => p.pose === filter)), [all, filter]);
  const sections = useMemo(() => groupPhotosByMonth(filtered, locale), [filtered, locale]);
  // SectionList of 3-tile rows (G-059): virtualized instead of a ScrollView grid.
  const rowSections = useMemo(
    () => sections.map((s) => ({ key: s.key, title: s.title, data: toRows(s.data) })),
    [sections],
  );

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return prev;
      haptics.selection();
      return [...prev, id];
    });
  }, []);

  const onPressTile = useCallback(
    (photo: ProgressPhoto) => {
      if (selecting) toggle(photo.id);
      else setViewerId(photo.id);
    },
    [selecting, toggle],
  );

  const onLongPressTile = useCallback(
    (photo: ProgressPhoto) => {
      if (!selecting) {
        setSelecting(true);
        haptics.medium();
      }
      toggle(photo.id);
    },
    [selecting, toggle],
  );

  const cancelSelection = useCallback(() => {
    setSelecting(false);
    setSelected([]);
  }, []);

  const renderRow = useCallback(
    ({ item }: { item: PhotoRow }) => (
      <View style={styles.grid}>
        {item.photos.map((photo, i) =>
          photo ? (
            <View key={photo.id} style={styles.cell}>
              <PhotoTile photo={photo} weightUnit={weightUnit} selected={selected.includes(photo.id)} selecting={selecting} onPress={() => onPressTile(photo)} onLongPress={() => onLongPressTile(photo)} />
            </View>
          ) : (
            <View key={`empty-${item.key}-${i}`} style={styles.cell} />
          ),
        )}
      </View>
    ),
    [onLongPressTile, onPressTile, selected, selecting, weightUnit],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: { title: string } }) => (
      <Text variant="micro" tone="t3">
        {section.title}
      </Text>
    ),
    [],
  );

  const listHeader = (
    <View style={styles.header}>
      <Text variant="caption" tone="t3">
        {t('photos.privateNote')}
      </Text>
      <SegmentedControl
        options={[{ key: 'all', label: t('photos.filter.all') }, ...PHOTO_POSES.map((key) => ({ key, label: t(`photos.poses.${key}`) }))]}
        value={filter}
        onChange={(key) => setFilter(key as Filter)}
      />
      {selecting ? (
        <Text variant="bodySm" tone="t2">
          {t('photos.pickTwo')}
        </Text>
      ) : null}
    </View>
  );

  const listEmpty = (
    <EmptyState title={t('photos.emptyTitle')} body={t('photos.emptyBody')} cta={{ title: t('photos.add'), onPress: () => sheetRef.current?.open() }} />
  );

  return (
    <Screen
      fixed
      title={t('photos.title')}
      accessory={
        selecting ? (
          <Button title={t('photos.cancelSelection')} variant="ghost" size="sm" onPress={cancelSelection} />
        ) : (
          <Button title={t('photos.compare')} variant="ghost" size="sm" disabled={all.length < 2} onPress={() => setSelecting(true)} />
        )
      }
    >
      <View style={styles.list}>
        <SectionList
          sections={rowSections}
          keyExtractor={(item) => item.key}
          renderItem={renderRow}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          contentContainerStyle={styles.content}
        />
      </View>
      {selecting ? (
        <View style={styles.compareBar}>
          <Button
            title={t('photos.compareNow', { count: selected.length })}
            variant="primary"
            size="lg"
            disabled={selected.length !== 2}
            onPress={() => router.push(`/body/compare?a=${selected[0]}&b=${selected[1]}` as never)}
          />
        </View>
      ) : null}
      {!selecting ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('photos.add')}
          onPress={() => sheetRef.current?.open()}
          style={[styles.fab, { backgroundColor: c.primary, bottom: bottomInset + 16 }]}
        >
          <IconPlus size={26} color={c.ink} />
        </Pressable>
      ) : null}
      <PhotoViewer photo={all.find((p) => p.id === viewerId) ?? null} onClose={() => setViewerId(null)} />
      <ProgressPhotoSheet ref={sheetRef} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { gap: space.md, paddingBottom: 96 },
  header: { gap: space.sm },
  grid: { flexDirection: 'row', gap: space.xs },
  cell: { flex: 1 },
  compareBar: { paddingHorizontal: screenMargin, paddingVertical: space.sm },
  fab: { position: 'absolute', right: screenMargin, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
