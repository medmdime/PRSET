import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { PressableScale } from '@/components/ui/PressableScale';
import { IconChevronRight } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { EXERCISE_ROW_H } from '@/components/exercises/exercise-list-layout';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { buildExerciseRowA11y } from '@/components/exercises/row-a11y';
import { prefetchMediaKey } from '@/lib/media';
import type { ExerciseView } from '@/catalog/types';

/** Media keys already warmed this session (H-005 §5: prefetch once). */
const prefetched = new Set<string>();

/**
 * One exercise row, fixed height. Memoised: give it a stable `onPress` (it
 * receives the exercise id) and the row re-renders only when its own exercise
 * or selection order changes — which is what lets the list recycle cheaply.
 */
export const ExerciseRow = React.memo(function ExerciseRow({
  view,
  selectedOrder,
  selectable = false,
  onPress,
}: {
  view: ExerciseView;
  selectedOrder?: number | null;
  /** Selection mode (picker): shows the order square; otherwise a chevron (F-012). */
  selectable?: boolean;
  /** Called with the exercise id, so one stable callback serves every row. */
  onPress: (id: string) => void;
}) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const selected = selectedOrder != null;
  const id = view.id;
  const handlePress = useCallback(() => onPress(id), [onPress, id]);
  // H-005 §5: warm the disk cache with frame 0 when the row mounts (the
  // library list only mounts visible rows). Silent, never blocks the UI.
  useEffect(() => {
    if (view.media == null || prefetched.has(view.media)) return;
    prefetched.add(view.media);
    void prefetchMediaKey(view.media, false);
  }, [view.media]);
  const accessibilityLabel = buildExerciseRowA11y({
    base: t('exercises.rowA11y', {
      name: view.name,
      muscle: t(`muscles.${view.primaryMuscle}`),
      equipment: t(`equipment.${view.equipment}`),
    }),
    customSuffix: view.isCustom ? t('exercises.customA11y') : null,
    selectedSuffix: selected ? t('exercises.selectedPosition', { n: selectedOrder }) : null,
  });
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={handlePress}
      style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}
    >
      <ExerciseThumb name={view.name} mediaKey={view.media} size={44} playOnPress />
      <View style={styles.texts}>
        <View style={styles.nameRow}>
          <Text variant="headline" numberOfLines={1} style={styles.name}>
            {view.name}
          </Text>
          {view.isCustom ? (
            <View style={[styles.perso, { backgroundColor: c.s2 }]}>
              <Text variant="micro" tone="t2">
                {t('exercises.custom')}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="caption" tone="t3">
          {t(`muscles.${view.primaryMuscle}`)} · {t(`equipment.${view.equipment}`)}
        </Text>
      </View>
      {selectable ? (
        <View
          style={[
            styles.box,
            {
              borderColor: c.line,
              backgroundColor: selected ? c.primary : 'transparent',
              borderWidth: 1,
              borderRadius: radius.sm,
            },
          ]}
        >
          {selected ? (
            <Text variant="caption" tone="ink" style={styles.order}>
              {String(selectedOrder)}
            </Text>
          ) : null}
        </View>
      ) : (
        <IconChevronRight size={20} color={c.t3} />
      )}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  row: { height: EXERCISE_ROW_H, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderWidth: 1, borderRadius: radius.md },
  texts: { flex: 1, gap: space.xxs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.s6 },
  name: { flexShrink: 1 },
  perso: { height: 20, paddingHorizontal: space.sm, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  box: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  order: { textAlign: 'center' },
});
