import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { formatRecordValue } from '@/domain/records';
import { formatWeight, type WeightUnit } from '@/domain/calc';
import type { PrKind } from '@/domain/enums';
import { useLocale } from '@/lib/locale';
import { DARK, space } from '@/theme/tokens';

export function CelebrationRecordList({
  records,
  nameOf,
  unit,
  expanded,
  onExpand,
}: {
  records: { id: string; exerciseId: string; kind: PrKind; value: number; weightKg?: number | null }[];
  nameOf: (id: string) => string;
  unit: WeightUnit;
  expanded: boolean;
  onExpand: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rest = expanded ? records.slice(1) : records.slice(1, 5);
  const more = records.length > 5 && !expanded ? records.length - 5 : 0;
  if (rest.length === 0) return null;
  return (
    <View style={styles.list}>
      {rest.map((r) => {
        // G-068 (same fix as G-066 on detail): reps_at_weight interpolates
        // the tier, never the raw "{{weight}}" placeholder.
        const kindLabel =
          r.kind === 'reps_at_weight' && r.weightKg != null
            ? t('records.kind.reps_at_weight', { weight: formatWeight(r.weightKg, unit, { locale }) })
            : t(`records.kind.${r.kind}`);
        return (
          // Celebration ground stays black in both registers (T-111): raw dark tones, not theme tones.
          <Text key={r.id} variant="caption" style={{ color: DARK.t2 }}>
            {t('workoutDetail.recordLine', { exercise: nameOf(r.exerciseId), kind: kindLabel, value: formatRecordValue(r.kind, r.value, unit) })}
          </Text>
        );
      })}
      {more > 0 ? (
        <Text variant="caption" style={{ color: DARK.t3 }} onPress={onExpand}>
          {more === 1 ? t('workout.celebration.more_one', { count: more }) : t('workout.celebration.more_other', { count: more })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s6, marginTop: space.md, width: '100%' },
});