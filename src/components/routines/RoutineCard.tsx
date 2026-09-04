// Routine card (spec 04.2): title, preview, last-used caption, Démarrer,
// ⋯ menu trigger. Used in the tab (root and inside folders) and the hub.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, asc, eq, isNull } from 'drizzle-orm';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises, routineExercises } from '@/db/schema';
import type { RoutineTree } from '@/db/repo/routines';
import { useLocale } from '@/lib/locale';
import { relativeDays } from '@/lib/relative-time';
import { space } from '@/theme/tokens';

import { RoutineMenu } from './RoutineMenu';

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
  const names = rows.slice(0, 3).map((re) => {
    const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
    return view?.name ?? re.exerciseId;
  });
  const preview = names.length > 0 ? `${names.join(' · ')}${count > 3 ? ' · …' : ''}` : t('routines.card.noExercises');
  const a11yLabel = countLoaded ? t('routines.card.a11y', { title: routine.title, count }) : routine.title;
  // G-068: relativeDays already returns the full caption ("aujourd'hui" /
  // "hier" / "il y a 3 j") — wrapping it in routines.card.lastUsed
  // ("il y a {{time}}") produced "il y a aujourd'hui" (and a doubled
  // "il y a il y a 3 j"). Use it directly.
  const last = routine.lastUsedAt ? relativeDays(routine.lastUsedAt, now, locale) : t('routines.card.neverUsed');
  return (
    <Card material={chrome ? 'chrome' : 'opaque'}>
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} onPress={() => router.push({ pathname: '/routine/[id]', params: { id: routine.id } })}>
        <Text variant="hSm">{routine.title}</Text>
        <Text variant="caption" tone="t3" numberOfLines={2}>
          {preview}
        </Text>
      </PressableScale>
      <View style={styles.footer}>
        <Text variant="caption" tone="t3">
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
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
