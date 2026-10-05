// One exercise of a routine, read-only: thumbnail, name, muscle · equipment,
// and the sets in words (« 1 échauffement + 3 séries · 8–12 reps »). Shared by
// the routine preview and the program page.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { Text } from '@/components/ui/Text';
import type { ExerciseView } from '@/catalog/types';
import type { TargetSetLike } from '@/domain/routine-summary';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

import { setsSummaryText } from './summary-text';

export function RoutineExerciseRow({
  view,
  fallbackName,
  sets,
  trailing,
}: {
  view: ExerciseView | null;
  /** shown when the exercise no longer resolves (deleted custom exercise) */
  fallbackName: string;
  sets: TargetSetLike[];
  trailing?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = view?.name ?? fallbackName;
  const where = view ? `${t(`muscles.${view.primaryMuscle}`)} · ${t(`equipment.${view.equipment}`)}` : null;
  const summary = setsSummaryText(t, sets, view?.measureType ?? 'weight_reps', locale);
  return (
    <View style={styles.row}>
      <ExerciseThumb name={name} mediaKey={view?.media ?? null} size={56} />
      <View style={styles.text}>
        <Text variant="headline" numberOfLines={2}>
          {name}
        </Text>
        {where ? (
          <Text variant="caption" tone="t3" numberOfLines={1}>
            {where}
          </Text>
        ) : null}
        <Text variant="caption" tone="t2" numberOfLines={2}>
          {summary}
        </Text>
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: space.xxs },
});
