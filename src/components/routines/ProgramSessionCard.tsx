// One session of a program (spec 04.4): title, « N exercices · M séries »,
// and its exercises. Folded, it previews them as a row of thumbnails with the
// first names; unfolded, it lists each one with its thumbnail, muscle and
// sets in words. Read-only.

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { IconChevronDown, IconChevronUp } from '@/components/ui/icons';
import { resolveExercise } from '@/catalog/index';
import type { ProgramRoutine } from '@/catalog/programs';
import type { exercises } from '@/db/schema';
import { countSets } from '@/domain/routine-summary';
import type { AppLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

import { ExerciseThumbStack } from './ExerciseThumbStack';
import { RoutineExerciseRow } from './RoutineExerciseRow';
import { routineCountsText } from './summary-text';

const NAMES_SHOWN = 3;

export function ProgramSessionCard({
  routine,
  custom,
  locale,
  expanded,
  onToggle,
}: {
  routine: ProgramRoutine;
  custom: (typeof exercises.$inferSelect)[];
  locale: AppLocale;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const items = routine.exercises.map((ex, idx) => {
    const view = resolveExercise(ex.exerciseId, custom, locale);
    return { key: `${idx}`, ex, view, name: view?.name ?? ex.exerciseId, media: view?.media ?? null };
  });
  const counts = routineCountsText(t, items.length, countSets(routine.exercises));
  const preview = `${items.slice(0, NAMES_SHOWN).map((x) => x.name).join(' · ')}${items.length > NAMES_SHOWN ? ' · …' : ''}`;
  const Chevron = expanded ? IconChevronUp : IconChevronDown;
  return (
    <Card style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${routine.title}, ${counts}`} onPress={onToggle} style={styles.header}>
        <View style={styles.heading}>
          <Text variant="hSm" numberOfLines={1}>
            {routine.title}
          </Text>
          <Text variant="caption" tone="t3">
            {counts}
          </Text>
        </View>
        <Chevron size={20} color={c.t3} />
      </Pressable>
      {expanded ? (
        items.map((it, idx) => (
          <View key={it.key} style={[styles.exercise, idx > 0 ? { borderTopColor: c.line, borderTopWidth: StyleSheet.hairlineWidth } : null]}>
            <RoutineExerciseRow view={it.view} fallbackName={it.ex.exerciseId} sets={it.ex.sets} />
          </View>
        ))
      ) : (
        <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onPress={onToggle} style={styles.preview}>
          <ExerciseThumbStack items={items} />
          <Text variant="caption" tone="t2" numberOfLines={2}>
            {preview}
          </Text>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  heading: { flex: 1, gap: space.xxs },
  preview: { gap: space.md },
  exercise: { paddingTop: space.md },
});
