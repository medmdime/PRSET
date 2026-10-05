import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';

import { ExerciseRow } from '@/components/exercises/ExerciseRow';
import type { ExerciseListItem } from '@/components/exercises/exercise-list-data';
import { EXERCISE_HEADER_H, EXERCISE_LIST_GAP, EXERCISE_ROW_H, exerciseCellHeight } from '@/components/exercises/exercise-list-layout';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { radius, screenMargin, space } from '@/theme/tokens';

export const ROW_H = EXERCISE_ROW_H;
export const HEADER_H = EXERCISE_HEADER_H;

export type ListItem = ExerciseListItem;

interface Props {
  isReady: boolean;
  query: string;
  items: readonly ListItem[];
  /** Stable callback: rows are memoised and receive the exercise id. */
  onPressRow: (id: string) => void;
  onEmptyCta: () => void;
  /** Controls (sort, filter chips) rendered in `ListHeaderComponent` (K-010). */
  header?: React.ReactElement | null;
}

const SKELETON_ROWS = Array.from({ length: 8 }, (_, i) => i);

const keyOf = (item: ListItem) => item.key;
const typeOf = (item: ListItem) => item.type;

/**
 * Letter of an A→Z section. No background: the page behind is the app
 * background image, not a flat colour, so any fill here shows as a block.
 */
const LetterHeader = React.memo(function LetterHeader({ letter }: { letter: string }) {
  return (
    <View accessibilityRole="header" style={styles.letter}>
      <Text variant="micro" tone="t3">
        {letter}
      </Text>
    </View>
  );
});

/**
 * The exercises tab list (spec 05.1): a FlashList of letter headers and rows.
 *
 * K-010: it is the screen's first descendant at the top edge with
 * `contentInsetAdjustmentBehavior="automatic"` so the native large title
 * collapses like Profil; the sort/filter controls render in
 * `ListHeaderComponent`. One list instance serves the loading, empty and
 * filled states, so the scroll view is never replaced.
 *
 * Cells are recycled: two cell types (`getItemType`), each of constant height
 * (the gap lives inside the cell — FlashList positions cells itself and
 * ignores a content `gap`).
 */
export function ExerciseListView({ isReady, query, items, onPressRow, onEmptyCta, header }: Props) {
  const { t } = useTranslation();
  const bottomInset = useBottomInset();

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ListItem>) =>
      item.type === 'header' ? (
        <LetterHeader letter={item.letter} />
      ) : (
        <View style={styles.cell}>
          <ExerciseRow view={item.view} onPress={onPressRow} />
        </View>
      ),
    [onPressRow],
  );

  const empty = useMemo(() => {
    if (!isReady) {
      return (
        <View style={styles.skeletons}>
          {SKELETON_ROWS.map((i) => (
            <Skeleton key={i} height={ROW_H} radius={radius.md} />
          ))}
        </View>
      );
    }
    return (
      <EmptyState
        title={query ? t('exercises.emptySearch.title', { query }) : t('exercises.empty')}
        body={query ? t('exercises.emptySearch.body') : undefined}
        cta={query ? { title: t('exercises.emptySearch.cta', { query }), onPress: onEmptyCta } : undefined}
      />
    );
  }, [isReady, query, t, onEmptyCta]);

  const contentStyle = useMemo(() => ({ paddingHorizontal: screenMargin, paddingBottom: bottomInset + space.lg }), [bottomInset]);

  return (
    <FlashList
      style={styles.flex}
      data={isReady ? items : NO_ITEMS}
      keyExtractor={keyOf}
      getItemType={typeOf}
      renderItem={renderItem}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={header}
      ListHeaderComponentStyle={styles.header}
      ListEmptyComponent={empty}
      contentContainerStyle={contentStyle}
    />
  );
}

const NO_ITEMS: readonly ListItem[] = [];

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingBottom: space.sm },
  skeletons: { gap: space.sm },
  cell: { height: exerciseCellHeight('row') },
  letter: { height: exerciseCellHeight('header'), justifyContent: 'flex-end', paddingBottom: space.xs + EXERCISE_LIST_GAP, paddingHorizontal: space.xs },
});
