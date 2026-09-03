import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { LineChart } from '@/components/charts/LineChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { movingAverage } from '@/components/charts/adapters';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { formatNumber, formatWeight, unitToKg } from '@/domain/calc';
import { db } from '@/db/client';
import { addMeasurement } from '@/db/repo/measurements';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

const DAY_MS = 86_400_000;

/** Body weight: raw points dimmed + MA7 solid + dashed goal; « + » quick-adds a measurement. */
export function WeightCard({ points }: { points: { t: number; v: number }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const goal = useSettings((s) => s.weightGoalKg);
  const sheet = useRef<SheetHandle>(null);
  const [draft, setDraft] = useState('');

  const ma = useMemo(() => movingAverage(points, 7), [points]);
  const last = points[points.length - 1];
  const monthAgo = last ? [...points].reverse().find((p) => last.t - p.t >= 30 * DAY_MS) : undefined;
  const subtitle =
    last != null
      ? monthAgo
        ? `${formatWeight(last.v, unit, { locale })} · ${t('dashboard.weight.delta30', { delta: formatWeight(last.v - monthAgo.v, unit, { locale }) })}`
        : t('dashboard.weight.current', { value: formatWeight(last.v, unit, { locale }) })
      : t('dashboard.weight.empty');

  const save = () => {
    const raw = Number(draft.replace(',', '.'));
    if (!Number.isFinite(raw) || raw <= 0) return;
    addMeasurement(db, { kind: 'weight', value: unitToKg(raw, unit) });
    setDraft('');
    sheet.current?.dismiss();
  };

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.weight.title')}
        subtitle={subtitle}
        empty={points.length === 0}
        height={points.length === 0 ? 120 : 180}
      >
        <View style={styles.body}>
          <View style={styles.header}>
            <View style={styles.goal}>
              {goal != null ? (
                <Text variant="caption" tone="t3">
                  {t('dashboard.weight.goal', { value: formatWeight(goal, unit, { locale }) })}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.addWeight')}
              hitSlop={12}
              onPress={() => sheet.current?.present()}
            >
              <Text variant="headline">＋</Text>
            </Pressable>
          </View>
          <LineChart
            data={points.map((p) => ({ t: p.t, v: p.v }))}
            formatValue={(v) => formatNumber(v, locale, 1)}
            goal={goal ?? undefined}
            showMovingAverage
          />
          {ma.length > 0 ? <Text variant="micro" tone="t3">{`MA7: ${formatNumber(ma[ma.length - 1]!.v, locale, 1)}`}</Text> : null}
        </View>
      </ChartFrame>
      <Sheet ref={sheet} title={t('dashboard.addWeight')}>
        <View style={styles.sheet}>
          <Field
            label={t('dashboard.weight.title')}
            value={draft}
            onChangeText={setDraft}
            keyboardType="decimal-pad"
            placeholder={formatNumber(78.4, locale, 1)}
            right={
              <Text variant="caption" tone="t3">
                {unit}
              </Text>
            }
          />
          <Button title={t('common.save')} onPress={save} />
        </View>
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goal: { flex: 1 },
  sheet: { gap: space.md },
});
