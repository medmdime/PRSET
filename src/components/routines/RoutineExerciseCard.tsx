import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { formatChrono } from '@/domain/calc';
import { formatTarget } from '@/domain/targets';
import { groupLabel } from '@/domain/supersets';
import type { WeightUnit } from '@/domain/calc';
import type { RoutineTree } from '@/db/repo/routines';
import type { ExerciseView } from '@/catalog/types';
import { space } from '@/theme/tokens';

export function RoutineExerciseCard({
  re,
  view,
  weightUnit,
  onPress,
}: {
  re: RoutineTree['exercises'][number];
  view: ExerciseView | null;
  weightUnit: WeightUnit;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.exerciseWrap}>
      <Card style={styles.exerciseCard}>
        <Pressable accessibilityRole="button" onPress={onPress}>
          <Text variant="headline">{view?.name ?? re.exerciseId}</Text>
        </Pressable>
        {re.supersetGroup != null ? (
          <View style={styles.supersetChip}>
            <Chip label={t('workout.superset.label', { letter: groupLabel(re.supersetGroup) })} size="sm" selected={false} />
          </View>
        ) : null}
        {re.sets.map((s, idx) => (
          <Text key={s.id} variant="caption">
            {t('routines.detail.setLine', { n: idx + 1, target: formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit) })}
          </Text>
        ))}
        {re.restSeconds != null ? (
          <Text variant="caption" tone="t3">
            {t('routines.detail.rest', { time: formatChrono(re.restSeconds) })}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  exerciseWrap: { flexDirection: 'row', gap: space.sm },
  supersetChip: { alignSelf: 'flex-start' },
  exerciseCard: { flex: 1, gap: space.s6 },
});