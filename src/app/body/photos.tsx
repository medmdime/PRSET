// B5 progress-photos gallery (spec 07.5, G-044): private chronological grid
// grouped by month, pose filter, long-press selection of 2 → comparator.

import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { MeasurementEntrySheet, type MeasurementEntrySheetHandle } from '@/components/body/MeasurementEntrySheet';
import { PhotoTile } from '@/components/body/PhotoTile';
import { PhotoViewer } from '@/components/body/PhotoViewer';
import { ProgressPhotoSheet, type ProgressPhotoSheetHandle } from '@/components/body/ProgressPhotoSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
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
import { radius, screenMargin, space } from '@/theme/tokens';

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
  const privateNoteSeen = useSettings((s) => s.photosPrivateNoteSeen);
  const bottomInset = useBottomInset();
  const sheetRef = useRef<ProgressPhotoSheetHandle>(null);
  const entryRef = useRef<MeasurementEntrySheetHandle>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!useSettings.getState().photosPrivateNoteSeen) useSettings.getState().set({ photosPrivateNoteSeen: true });
  }, []);

  const { data } = useLiveQuery(db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)));
  const loading = data === undefined;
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
      else setViewerIndex(filtered.findIndex((p) => p.id === photo.id));
    },
    [selecting, toggle, filtered],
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
      {!privateNoteSeen ? (
        <Text variant="caption" tone="t3">
          {t('photos.privateNote')}
        </Text>
      ) : null}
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

  const listEmpty = loading ? (
    <View style={styles.grid}>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={styles.cell}>
          <Skeleton height={112} radius={radius.sm} />
        </View>
      ))}
    </View>
  ) : (
    <EmptyState title={t('photos.emptyTitle')} body={t('photos.emptyBody')} cta={{ title: t('photos.add'), onPress: () => sheetRef.current?.open() }} />
  );

  const openWeightEntry = useCallback(() => {
    sheetRef.current?.dismiss();
    setTimeout(() => entryRef.current?.open({ kind: 'weight' }), 350);
  }, []);

  const goCompare = useCallback(() => {
    router.push({ pathname: '/body/compare', params: { a: selected[0] ?? '', b: selected[1] ?? '' } });
    cancelSelection();
  }, [router, selected, cancelSelection]);

  return (
    <>
    {/* H-013: native header carries the title + compare/selection actions. */}
    <Stack.Screen
      options={{
        title: t('photos.title'),
        headerRight: () =>
          selecting ? (
            <View style={styles.accessoryRow}>
              <Button title={t('photos.compareNow', { count: selected.length })} variant="primary" size="sm" disabled={selected.length !== 2} onPress={goCompare} />
              <Button title={t('photos.cancelSelection')} variant="ghost" size="sm" onPress={cancelSelection} />
            </View>
          ) : (
            <Button title={t('photos.compare')} variant="ghost" size="sm" disabled={all.length < 2} onPress={() => setSelecting(true)} />
          ),
      }}
    />
    <Screen fixed>
      <View style={styles.list}>
        <SectionList
          sections={rowSections}
          keyExtractor={(item) => item.key}
          renderItem={renderRow}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={false}
          contentInsetAdjustmentBehavior="automatic"
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          contentContainerStyle={styles.content}
        />
      </View>
      {selecting ? (
        <View style={styles.compareBar}>
          <Button title={t('photos.compareNow', { count: selected.length })} variant="primary" size="lg" disabled={selected.length !== 2} onPress={goCompare} />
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
      {viewerIndex != null && filtered.length > 0 ? (
        <PhotoViewer photos={filtered} index={Math.min(viewerIndex, filtered.length - 1)} onClose={() => setViewerIndex(null)} onIndexChange={setViewerIndex} />
      ) : null}
      <ProgressPhotoSheet ref={sheetRef} onAddWeight={openWeightEntry} />
      <MeasurementEntrySheet ref={entryRef} />
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingBottom: space.s96 },
  header: { gap: space.sm },
  accessoryRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grid: { flexDirection: 'row', gap: space.xs },
  cell: { flex: 1 },
  compareBar: { paddingHorizontal: screenMargin, paddingVertical: space.sm },
  fab: { position: 'absolute', right: screenMargin, width: 56, height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
