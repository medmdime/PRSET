import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { ParseResult } from '@/import/types';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

/** The board's 3 stat tiles: Séances / Exercices reconnus / À associer. */
export function PreviewStats({ parsed, recognised, toMap }: { parsed: ParseResult; recognised: number; toMap: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? enUS : fr;
  const { from, to, sets } = useMemo(() => {
    const starts = parsed.workouts.map((w) => w.startedAt);
    const fmt = (n: number) => format(n, 'd MMM yyyy', { locale: dateLocale });
    return {
      from: fmt(Math.min(...starts)),
      to: fmt(Math.max(...starts)),
      sets: parsed.workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e.sets.length, 0), 0),
    };
  }, [parsed, dateLocale]);
  const tiles = [
    { value: parsed.workouts.length, label: t('import.stats.workouts'), tone: 't1' as const },
    { value: recognised, label: t('import.stats.recognised'), tone: 't1' as const },
    { value: toMap, label: t('import.stats.toMap'), tone: toMap > 0 ? ('warm' as const) : ('t1' as const) },
  ];
  return (
    <View style={styles.block}>
      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <Card key={tile.label} style={styles.tile}>
            <Text variant="numLg" tone={tile.tone} tabular>
              {tile.value}
            </Text>
            <Text variant="micro" tone="t3">
              {tile.label}
            </Text>
          </Card>
        ))}
      </View>
      <Text variant="caption" tone="t3">
        {t('import.range', { from, to, sets })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, alignItems: 'center', gap: space.xs },
});
