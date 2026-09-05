import React, { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseRow } from '@/components/exercises/ExerciseRow';
import { EXERCISE_HEADER_H, EXERCISE_ROW_H } from '@/components/exercises/exercise-list-layout';
import type { ExerciseView } from '@/catalog/types';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import {screenMargin, space} from '@/theme/tokens';

export const ROW_H = EXERCISE_ROW_H;
export const HEADER_H = EXERCISE_HEADER_H;

export interface ListItem {
  key: string;
  type: 'header' | 'row';
  letter?: string;
  view?: ExerciseView;
}
export interface LayoutItem {
  length: number;
  offset: number;
  index: number;
}

interface Props {
  isReady: boolean;
  query: string;
  items: ListItem[];
  layout: LayoutItem[];
  sticky: number[];
  onPressRow: (id: string) => void;
  onEmptyCta: () => void;
  /** Controls (sort, filter chips) rendered in `ListHeaderComponent` (K-010). */
  header?: React.ReactElement | null;
}

/** Skeleton / empty state / letter-sticky list of the exercises tab (spec 05.1). */
export function ExerciseListView({ isReady, query, items, layout, sticky, onPressRow, onEmptyCta, header }: Props) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const bg = c.bg;
  const bottomInset = useBottomInset();

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) =>
      item.type === 'header' ? (
        <View style={[styles.stickyHeader, { backgroundColor: bg }]}>
          <Text variant="micro" tone="t3">
            {item.letter}
          </Text>
        </View>
      ) : (
        <ExerciseRow view={item.view!} onPress={() => onPressRow(item.view!.id)} />
      ),
    [bg, onPressRow],
  );

  if (!isReady) {
    return (
      <FlatList
        style={styles.flex}
        data={[] as ListItem[]}
        keyExtractor={(it) => it.key}
        renderItem={renderItem}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.skeletons}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} height={ROW_H} radius={12} />
            ))}
          </View>
        }
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
      />
    );
  }
  if (items.length === 0) {
    return (
      <FlatList
        style={styles.flex}
        data={[] as ListItem[]}
        keyExtractor={(it) => it.key}
        renderItem={renderItem}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            title={query ? t('exercises.emptySearch.title', { query }) : t('exercises.empty')}
            body={query ? t('exercises.emptySearch.body') : undefined}
            cta={
              query
                ? {
                    title: t('exercises.emptySearch.cta', { query }),
                    onPress: onEmptyCta,
                  }
                : undefined
            }
          />
        }
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
      />
    );
  }

  // K-010: this FlatList is the screen's first descendant at the top edge
  // with `contentInsetAdjustmentBehavior="automatic"` so the native large
  // title collapses and blurs like Profil; the sort/filter controls render
  // in `ListHeaderComponent`.
  return (
    <FlatList
      style={styles.flex}
      data={items}
      keyExtractor={(it) => it.key}
      renderItem={renderItem}
      getItemLayout={(_, i) => layout[i]!}
      stickyHeaderIndices={sticky}
      initialNumToRender={20}
      windowSize={7}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      removeClippedSubviews
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={header}
      contentContainerStyle={[styles.list, { paddingBottom: bottomInset + 16 }]}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  skeletons: { gap: space.sm },
  list: { gap: space.xs, paddingHorizontal: screenMargin },
  stickyHeader: { height: HEADER_H, justifyContent: 'flex-end', paddingBottom: space.xs },
});