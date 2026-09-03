import { useRouter } from 'expo-router';
import React, { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { MeasurementEntrySheet, type MeasurementEntrySheetHandle } from '@/components/body/MeasurementEntrySheet';
import { WeightCard } from '@/components/body/WeightCard';
import { delta30, displayValue, trend, trendGlyph } from '@/components/body/format';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { db } from '@/db/client';
import { bodyMeasurements, progressPhotos, type BodyMeasurement } from '@/db/schema';
import { MEASUREMENT_KINDS, type MeasurementKind } from '@/domain/enums';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

const TILE_KINDS = MEASUREMENT_KINDS.filter((k) => k !== 'weight');

function Tile({ kind, latest, list, onOpen, onQuickAdd }: { kind: MeasurementKind; latest: BodyMeasurement | undefined; list: BodyMeasurement[]; onOpen: () => void; onQuickAdd: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const label = t(`body.kinds.${kind}`);
  const valueText = latest ? displayValue(kind, latest.value, { weightUnit, lengthUnit }, locale).text : t('body.noValue');
  const glyph = latest ? trendGlyph(trend(list)) : null;
  const trendLabel = latest ? t(trend(list) === 'up' ? 'body.trendUp' : trend(list) === 'down' ? 'body.trendDown' : 'body.trendFlat') : null;
  return (
    <Pressable
      style={styles.tile}
      accessibilityRole="button"
      accessibilityLabel={t('body.tileA11y', { kind: label, value: valueText, trend: trendLabel ?? '' })}
      onPress={onOpen}
      onLongPress={onQuickAdd}
    >
      <Card>
        <Text variant="bodySm" tone="t2" numberOfLines={2}>
          {label}
        </Text>
        <View style={styles.tileValue}>
          <Text variant="num" tabular>
            {valueText}
          </Text>
          {glyph ? (
            <Text variant="caption" tone="t3">
              {glyph}
            </Text>
          ) : null}
        </View>
        {latest == null ? (
          <Text variant="caption" tone="t3">
            {t('body.tileEmpty')}
          </Text>
        ) : null}
      </Card>
    </Pressable>
  );
}

/** B1 measurements home (spec 07.1): weight card, 14 tiles, photos row, add button. */
export default function BodyHomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const weightGoalKg = useSettings((s) => s.weightGoalKg);
  const sheetRef = useRef<MeasurementEntrySheetHandle>(null);

  const { data: rows } = useLiveQuery(db.select().from(bodyMeasurements).where(isNull(bodyMeasurements.deletedAt)));
  const { data: photos } = useLiveQuery(db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)));

  const byKind = useMemo(() => {
    const map = new Map<MeasurementKind, BodyMeasurement[]>();
    for (const r of (rows ?? []) as BodyMeasurement[]) {
      const arr = map.get(r.kind as MeasurementKind) ?? [];
      arr.push(r);
      map.set(r.kind as MeasurementKind, arr);
    }
    for (const arr of map.values()) arr.sort((a, b) => a.measuredAt - b.measuredAt);
    return map;
  }, [rows]);

  const weightList = byKind.get('weight') ?? [];
  const weightLatest = weightList.length ? weightList[weightList.length - 1] : undefined;
  const photoCount = (photos ?? []).length;

  return (
    <Screen title={t('body.title')}>
      {(rows ?? []).length === 0 ? <EmptyState title={t('body.emptyTitle')} cta={{ title: t('body.emptyCta'), onPress: () => sheetRef.current?.open({ kind: 'weight' }) }} /> : null}
      <WeightCard
        latest={weightLatest}
        list={weightList}
        delta={delta30(weightList)}
        goalKg={weightGoalKg}
        onOpen={() => router.push('/body/weight' as never)}
        onAdd={() => sheetRef.current?.open({ kind: 'weight' })}
      />
      <Text variant="micro" tone="t3">
        {t('body.otherMeasures')}
      </Text>
      <View style={styles.grid}>
        {TILE_KINDS.map((kind) => {
          const list = byKind.get(kind) ?? [];
          const latest = list.length ? list[list.length - 1] : undefined;
          return (
            <Tile
              key={kind}
              kind={kind}
              latest={latest}
              list={list}
              onOpen={() => router.push(`/body/${kind}` as never)}
              onQuickAdd={() => sheetRef.current?.open({ kind })}
            />
          );
        })}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t('body.photosRow')} onPress={() => router.push('/body/photos' as never)}>
        <Card>
          <View style={styles.photosRow}>
            <Text variant="bodySm">📸 {t('body.photosRow')}</Text>
            <View style={styles.photosMeta}>
              <Text variant="caption" tone="t3">
                {photoCount === 0 ? t('body.photosNone') : t(photoCount === 1 ? 'body.photosCount_one' : 'body.photosCount_other', { count: photoCount })}
              </Text>
              <IconChevronRight size={16} />
            </View>
          </View>
        </Card>
      </Pressable>
      <Button title={t('body.add')} variant="primary" size="lg" onPress={() => sheetRef.current?.open({ kind: 'weight' })} />
      <MeasurementEntrySheet ref={sheetRef} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { flexGrow: 1, flexBasis: '45%', minHeight: 88 },
  tileValue: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, marginTop: space.xs },
  photosRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  photosMeta: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
