import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { PressableScale } from '@/components/ui/PressableScale';
import type { PersonalRecord } from '@/db/schema';
import { formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { formatRecordDelta, formatRecordValue } from './format';

interface Props {
  record: PersonalRecord;
  exerciseName: string;
  onPress: () => void;
}

/** One current record row (spec 06.3 §7, T-056 step 2): shared with the dashboard card. */
export function RecordRow({ record, exerciseName, onPress }: Props) {
  const { t } = useTranslation();
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const { c } = useTheme();

  const kind =
    record.kind === 'reps_at_weight' && record.weightKg != null
      ? t('records.kind.reps_at_weight', { weight: formatWeight(record.weightKg, unit, { locale }) })
      : t(`records.kind.${record.kind}`);
  const value = formatRecordValue(record, unit, locale);
  const delta = formatRecordDelta(record, unit, locale);
  const date = format(new Date(record.achievedAt), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr });

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${exerciseName}, ${kind}, ${value}`}
      onPress={onPress}
      style={[styles.row, { borderBottomColor: c.line }]}
    >
      <View style={[styles.pill, { backgroundColor: c.primary }]}>
        <Text variant="bodySm" tone="ink">
          🏆
        </Text>
      </View>
      <View style={styles.main}>
        <Text variant="headline" numberOfLines={1}>
          {exerciseName}
        </Text>
        <Text variant="caption" tone="t3" numberOfLines={1}>
          {kind}
        </Text>
      </View>
      <View style={styles.right}>
        <Text variant="num" tabular align="right" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {value}
        </Text>
        {delta ? (
          <Text variant="caption" tone="success" align="right" numberOfLines={1}>
            {delta}
          </Text>
        ) : (
          <Text variant="caption" tone="t4" align="right" numberOfLines={1}>
            {t('records.first')}
          </Text>
        )}
        <Text variant="caption" tone="t4" align="right" numberOfLines={1}>
          {date}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { flex: 1, gap: space.xxs },
  right: { alignItems: 'flex-end', gap: space.xxs },
});
