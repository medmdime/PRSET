import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/theme/ThemeProvider';
import { SUPERSET } from '@/theme/tokens';
import { columnsFor } from '@/domain/columns';
import type { ExerciseView } from '@/catalog/types';
import type { WorkoutSet } from '@/db/schema';
import { useSettings } from '@/store/settings';

export function ExerciseBlock({
  view,
  sets,
  note,
  supersetGroup,
  onMenu,
  onAddSet,
  onToggleSet,
  onReplace,
}: {
  view: ExerciseView | null;
  sets: WorkoutSet[];
  note?: string | null;
  supersetGroup?: number | null;
  onMenu: () => void;
  onAddSet: () => void;
  onToggleSet: (id: string) => void;
  onReplace: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const weightUnit = useSettings((s) => s.weightUnit);
  const weightLabel = weightUnit === 'lb' ? t('workout.columns.lb') : t('workout.columns.kg');
  const cols = columnsFor(view?.measureType ?? 'weight_reps', weightLabel);
  const barColor = supersetGroup != null ? SUPERSET[supersetGroup % SUPERSET.length] : undefined;
  return (
    <Card style={[styles.card, barColor ? { borderLeftWidth: 4, borderLeftColor: barColor } : null]}>
      <View style={styles.header}>
        <View style={[styles.thumb, { backgroundColor: c.s2 }]}>
          <Text variant="caption">{view?.name?.[0] ?? '?'}</Text>
        </View>
        <View style={styles.headerTexts}>
          <Pressable onPress={onReplace}>
            <Text variant="headline">{view?.name ?? 'Exercice'}</Text>
          </Pressable>
          <Text variant="caption" tone="t3">
            {view ? `${t(`muscles.${view.primaryMuscle}`)} · ${t(`equipment.${view.equipment}`)}` : ''}
          </Text>
          {note ? (
            <Text variant="caption" tone="t2">
              {note}
            </Text>
          ) : null}
        </View>
        <IconButton icon="more-horizontal" label={t('common.moreActions')} onPress={onMenu} size={36} />
      </View>
      <View style={styles.colHeader}>
        {cols.map((col) => (
          <Text key={col.key} variant="micro" tone="t3" style={{ width: col.width, textAlign: 'center' }}>
            {t(col.label)}
          </Text>
        ))}
      </View>
      {sets.map((s, idx) => (
        <View key={s.id} style={styles.row}>
          <Text variant="num" style={{ width: 40, textAlign: 'center' }}>
            {String(idx + 1)}
          </Text>
          <Text variant="caption" tone="t3" style={{ width: 96, textAlign: 'center' }}>
            —
          </Text>
          <Text variant="num" style={{ width: 64, textAlign: 'center' }}>
            {s.weightKg != null ? String(s.weightKg) : '—'}
          </Text>
          <Text variant="num" style={{ width: 64, textAlign: 'center' }}>
            {s.reps != null ? String(s.reps) : '—'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={s.completed ? t('workout.setDone') : t('workout.setTodo')}
            onPress={() => onToggleSet(s.id)}
            style={[styles.check, { backgroundColor: s.completed ? c.success : 'transparent', borderColor: c.line, borderWidth: 1 }]}
          >
            {s.completed ? <Text tone="ink">✓</Text> : null}
          </Pressable>
        </View>
      ))}
      <Button title={t('workout.addSet')} variant="ghost" size="sm" onPress={onAddSet} style={styles.addSet} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  headerTexts: { flex: 1, gap: 2 },
  colHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  check: { width: 48, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  addSet: { marginTop: 4 },
});
