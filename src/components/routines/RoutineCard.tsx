// Routine card (spec 04.2): title, « N exercices · M séries », a row of
// exercise thumbnails, the first exercise names, last-used caption, Démarrer,
// ⋯ menu trigger. Used in the routines list (root and inside folders) and the
// Séance hub.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises, routineExercises, routineSets } from '@/db/schema';
import type { RoutineTree } from '@/db/repo/routines';
import { countSets } from '@/domain/routine-summary';
import { useLocale } from '@/lib/locale';
import { relativeDays } from '@/lib/relative-time';
import { space } from '@/theme/tokens';

import { ExerciseThumbStack } from './ExerciseThumbStack';
import { RoutineMenu } from './RoutineMenu';
import { routineCountsText } from './summary-text';

/** How many exercise names the preview line spells out before « … ». */
const NAMES_SHOWN = 3;

export function RoutineCard({ routine, onStart, onMove, onShare, chrome }: { routine: RoutineTree; onStart: () => void; onMove: (routineId: string) => void; onShare: (routineId: string) => void; chrome?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const router = useRouter();
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const { data: liveRows } = useLiveQuery(
    db.select().from(routineExercises).where(and(eq(routineExercises.routineId, routine.id), isNull(routineExercises.deletedAt))).orderBy(asc(routineExercises.position)),
    [routine.id],
  );
  const [now] = React.useState(() => Date.now());
  // G-071: the count (and preview) comes from this routine's live exercise
  // rows, not the passed tree snapshot (stale inside DragList, whose resync
  // key is ids only). No zero flash: the count renders only once loaded.
  const rows = (liveRows as unknown as typeof routineExercises.$inferSelect[] | undefined) ?? routine.exercises;
  const countLoaded = liveRows !== undefined;
  const count = rows.length;
  // Same rule for the set count: live rows of these exercises, the tree until they arrive.
  const rowIds = rows.map((r) => r.id);
  const { data: liveSets } = useLiveQuery(
    rowIds.length > 0
      ? db.select({ id: routineSets.id }).from(routineSets).where(and(inArray(routineSets.routineExerciseId, rowIds), isNull(routineSets.deletedAt)))
      : db.select({ id: routineSets.id }).from(routineSets).where(eq(routineSets.routineExerciseId, '')),
    [rowIds.join(',')],
  );
  const setCount = countLoaded && liveSets !== undefined ? (liveSets as unknown as { id: string }[]).length : countSets(routine.exercises);
  const customRows = (custom as unknown as typeof exercises.$inferSelect[]) ?? [];
  const thumbs = rows.map((re) => {
    const view = resolveExercise(re.exerciseId, customRows, locale);
    return { key: re.id, name: view?.name ?? re.exerciseId, media: view?.media ?? null };
  });
  const names = thumbs.slice(0, NAMES_SHOWN).map((x) => x.name);
  const preview = `${names.join(' · ')}${count > NAMES_SHOWN ? ' · …' : ''}`;
  const a11yLabel = countLoaded ? t('routines.card.a11y', { title: routine.title, count }) : routine.title;
  // G-068: relativeDays already returns the full caption ("aujourd'hui" /
  // "hier" / "il y a 3 j") — wrapping it in routines.card.lastUsed
  // ("il y a {{time}}") produced "il y a aujourd'hui" (and a doubled
  // "il y a il y a 3 j"). Use it directly.
  const last = routine.lastUsedAt ? relativeDays(routine.lastUsedAt, now, locale) : t('routines.card.neverUsed');
  return (
    <Card material={chrome ? 'chrome' : 'opaque'}>
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} onPress={() => router.push({ pathname: '/routine/[id]', params: { id: routine.id } })} style={styles.body}>
        <View style={styles.heading}>
          <Text variant="hSm" numberOfLines={1}>
            {routine.title}
          </Text>
          <Text variant="caption" tone="t3">
            {count === 0 ? t('routines.card.noExercises') : routineCountsText(t, count, setCount)}
          </Text>
        </View>
        {count > 0 ? (
          <>
            <ExerciseThumbStack items={thumbs} />
            <Text variant="caption" tone="t2" numberOfLines={2}>
              {preview}
            </Text>
          </>
        ) : null}
      </PressableScale>
      <View style={styles.footer}>
        <Text variant="caption" tone="t3" style={styles.last} numberOfLines={1}>
          {last}
        </Text>
        <View style={styles.actions}>
          <Button title={t('workout.start')} size="sm" variant="secondary" onPress={onStart} />
          <RoutineMenu routineId={routine.id} onMove={onMove} onShare={onShare} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  heading: { gap: space.xxs },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, marginTop: space.md },
  last: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
