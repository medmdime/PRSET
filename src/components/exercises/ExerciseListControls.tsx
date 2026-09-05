import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ActiveFilterChips } from '@/components/exercises/ActiveFilterChips';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Equipment, Muscle } from '@/domain/enums';
import {space} from '@/theme/tokens';

type Sort = 'alpha' | 'frequent' | 'recent';

interface Props {
  sort: Sort;
  onSortChange: (s: Sort) => void;
  muscles: Muscle[];
  equipment: Equipment[];
  onRemoveMuscle: (m: Muscle) => void;
  onRemoveEquipment: (e: Equipment) => void;
  onClearAll: () => void;
  onOpenMuscles: () => void;
  onOpenEquipment: () => void;
}

/** Sort segmented control and filter chips of the exercises tab (H-013: search lives in the native header; K-010: rendered in the list `ListHeaderComponent`, horizontal margins come from the list content). */
export function ExerciseListControls({ sort, onSortChange, muscles, equipment, onRemoveMuscle, onRemoveEquipment, onClearAll, onOpenMuscles, onOpenEquipment }: Props) {
  const { t } = useTranslation();
  const muscleLabel = muscles.length > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.muscle'), count: muscles.length }) : t('exercises.filters.muscle');
  const equipLabel = equipment.length > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.equipment'), count: equipment.length }) : t('exercises.filters.equipment');

  return (
    <View style={styles.top}>
      <SegmentedControl
        options={[
          { key: 'alpha', label: t('exercises.sort.alpha') },
          { key: 'frequent', label: t('exercises.sort.frequent') },
          { key: 'recent', label: t('exercises.sort.recent') },
        ]}
        value={sort}
        onChange={(k) => onSortChange(k as Sort)}
      />
      <View style={styles.filterRow}>
        <Chip label={muscleLabel} selected={muscles.length > 0} onPress={onOpenMuscles} />
        <Chip label={equipLabel} selected={equipment.length > 0} onPress={onOpenEquipment} />
      </View>
      {muscles.length + equipment.length > 0 ? (
        <ActiveFilterChips
          muscles={muscles}
          equipment={equipment}
          onRemoveMuscle={(m) => onRemoveMuscle(m as Muscle)}
          onRemoveEquipment={(e) => onRemoveEquipment(e as Equipment)}
          onClearAll={onClearAll}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.md },
  filterRow: { flexDirection: 'row', gap: space.sm },
});