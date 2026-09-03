import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatChrono } from '@/domain/calc';
import { formatTarget } from '@/domain/targets';
import type { WeightUnit } from '@/domain/calc';
import type { RoutineTree } from '@/db/repo/routines';
import type { ExerciseView } from '@/catalog/types';
import { SUPERSET, radius, space } from '@/theme/tokens';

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
  const bar = re.supersetGroup != null ? SUPERSET[re.supersetGroup % SUPERSET.length] : null;
  return (
    <View style={styles.exerciseWrap}>
      {bar ? <View style={[styles.supersetBar, { backgroundColor: bar }]} /> : null}
      <Card style={styles.exerciseCard}>
        <Pressable accessibilityRole="button" onPress={onPress}>
          <Text variant="headline">{view?.name ?? re.exerciseId}</Text>
        </Pressable>
        {re.restSeconds != null ? (
          <Text variant="caption" tone="t3">
            {t('routines.detail.rest', { time: formatChrono(re.restSeconds) })}
          </Text>
        ) : null}
        {re.sets.map((s, idx) => (
          <Text key={s.id} variant="caption">
            {t('routines.detail.setLine', { n: idx + 1, target: formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit) })}
          </Text>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  exerciseWrap: { flexDirection: 'row', gap: space.sm },
  supersetBar: { width: 4, borderRadius: radius.pill, alignSelf: 'stretch' },
  exerciseCard: { flex: 1, gap: 6, padding: space.md },
});