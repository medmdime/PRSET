import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ActiveFilterChips } from '@/components/exercises/ActiveFilterChips';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { IconClose } from '@/components/ui/icons';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Equipment, Muscle } from '@/domain/enums';
import {screenMargin, space} from '@/theme/tokens';

type Sort = 'alpha' | 'frequent' | 'recent';

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  onSubmit: () => void;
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

/** Search field, sort segmented control and filter chips of the exercises tab (spec 05.1). */
export function ExerciseListControls({ query, onQueryChange, onSubmit, sort, onSortChange, muscles, equipment, onRemoveMuscle, onRemoveEquipment, onClearAll, onOpenMuscles, onOpenEquipment }: Props) {
  const { t } = useTranslation();
  const muscleLabel = muscles.length > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.muscle'), count: muscles.length }) : t('exercises.filters.muscle');
  const equipLabel = equipment.length > 0 ? t('exercises.filters.withCount', { label: t('exercises.filters.equipment'), count: equipment.length }) : t('exercises.filters.equipment');

  return (
    <View style={styles.top}>
      <Field
        value={query}
        onChangeText={onQueryChange}
        placeholder={t('exercises.searchPlaceholder')}
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        accessibilityRole="search"
        right={
          query ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.clear')} hitSlop={8} onPress={() => onQueryChange('')}>
              <IconClose size={16} />
            </Pressable>
          ) : null
        }
      />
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
  top: { gap: space.md, paddingHorizontal: screenMargin, paddingTop: space.sm },
  filterRow: { flexDirection: 'row', gap: space.sm },
});