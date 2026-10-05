// One exercise of the routine preview (spec 04.3): thumbnail, name, muscle
// and the sets in words, then one labelled line per set (« Échauffement ·
// 10 reps », « Série 1 · 8–12 reps · 80 kg ») and the rest time.

import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { formatChrono } from '@/domain/calc';
import { groupLabel } from '@/domain/supersets';
import type { WeightUnit } from '@/domain/calc';
import type { RoutineTree } from '@/db/repo/routines';
import type { ExerciseView } from '@/catalog/types';
import { useLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { RoutineExerciseRow } from './RoutineExerciseRow';
import { setLabels, targetText } from './summary-text';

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
  const { c } = useTheme();
  const locale = useLocale();
  const measure = view?.measureType ?? 'weight_reps';
  const labels = setLabels(t, re.sets);
  return (
    <Card style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={view?.name ?? re.exerciseId} onPress={onPress}>
        <RoutineExerciseRow view={view} fallbackName={re.exerciseId} sets={re.sets} trailing={<IconChevronRight size={16} color={c.t3} />} />
      </Pressable>
      {re.supersetGroup != null ? (
        <View style={styles.supersetChip}>
          <Chip label={t('workout.superset.label', { letter: groupLabel(re.supersetGroup) })} size="sm" selected={false} />
        </View>
      ) : null}
      <View style={[styles.sets, { borderTopColor: c.line }]}>
        {re.sets.map((s, idx) => (
          <View key={s.id} style={styles.setLine}>
            <Text variant="caption" tone={s.setType === 'W' ? 'warm' : 't3'} style={styles.setLabel} numberOfLines={1}>
              {labels[idx]}
            </Text>
            <Text variant="caption" tone="t1" tabular style={styles.setTarget} numberOfLines={1}>
              {targetText(t, s, measure, weightUnit, locale)}
            </Text>
          </View>
        ))}
        {re.restSeconds != null ? (
          <Text variant="caption" tone="t3">
            {t('routines.detail.rest', { time: formatChrono(re.restSeconds) })}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  supersetChip: { alignSelf: 'flex-start' },
  sets: { gap: space.s6, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth },
  setLine: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  setLabel: { flex: 1 },
  setTarget: { flex: 1.4, textAlign: 'right' },
});
