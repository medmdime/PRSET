import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/store/toast';
import { useActiveWorkout } from '@/store/active-workout';
import { useRouter } from 'expo-router';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Stepper } from '@/components/ui/Stepper';
import { IconCheck } from '@/components/ui/icons';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';
import { useLocale } from '@/lib/locale';
import { radius, space } from '@/theme/tokens';
import { getSettings, useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';

export function ExerciseMenu({
  workoutExerciseId,
  exerciseId,
  onClose,
}: {
  workoutExerciseId: string;
  exerciseId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const locale = useLocale();
  const setExerciseNote = useActiveWorkout((s) => s.setExerciseNote);
  const removeExercise = useActiveWorkout((s) => s.removeExercise);
  const restoreLastRemovedExercise = useActiveWorkout((s) => s.restoreLastRemovedExercise);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const noteRef = useRef<SheetHandle>(null);
  const barRef = useRef<SheetHandle>(null);
  const supersetRef = useRef<SheetHandle>(null);
  const restRef = useRef<RestQuickSetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const restCurrent = (() => {
    try {
      return getExercisePrefs(db, exerciseId)?.restSeconds ?? getSettings().restDefaultS;
    } catch {
      return restDefaultS;
    }
  })();
  const [noteDraft, setNoteDraft] = useState('');
  const [barKg, setBarKg] = useState(20);
  const workout = useActiveWorkout((s) => s.workout);
  const current = workout?.exercises.find((e) => e.id === workoutExerciseId);
  const isInSuperset = current?.supersetGroup != null;
  const [picked, setPicked] = useState<string[]>([]);
  const createSuperset = useActiveWorkout((s) => s.createSuperset);
  const breakSuperset = useActiveWorkout((s) => s.breakSuperset);
  return (
    <View style={styles.container}>
      <Button title={t('workout.block.note')} variant="ghost" onPress={() => noteRef.current?.present()} />
      {isInSuperset ? (
        <Button
          title={t('workout.block.supersetBreak')}
          variant="ghost"
          onPress={async () => {
            await breakSuperset(current!.supersetGroup!);
            onClose();
          }}
        />
      ) : (
        <Button title={t('workout.block.supersetCreate')} variant="ghost" onPress={() => supersetRef.current?.present()} />
      )}
      <Button title={t('workout.block.replace')} variant="ghost" onPress={() => router.push(`/logger/pick-exercise?mode=replace&workoutExerciseId=${workoutExerciseId}` as never)} />
      <Button title={t('workout.reorder.title')} variant="ghost" onPress={() => { onClose(); router.push('/logger/reorder' as never); }} />
      <Button title={t('workout.block.restTimer')} variant="ghost" onPress={() => restRef.current?.present()} />
      <Button title={t('workout.block.barWeight')} variant="ghost" onPress={() => barRef.current?.present()} />
      <Button
        title={t('workout.block.remove')}
        variant="ghost"
        onPress={async () => {
          onClose();
          await removeExercise(workoutExerciseId);
          showToast({ message: t('workout.block.removedToast'), action: { label: t('common.undo'), onPress: () => restoreLastRemovedExercise() } });
        }}
      />
      <Sheet ref={noteRef} snapPoints={['40%']}>
        <Field label={t('workout.block.note')} value={noteDraft} onChangeText={setNoteDraft} placeholder={t('workout.block.notePlaceholder')} />
        <Button
          title={t('common.save')}
          onPress={async () => {
            await setExerciseNote(workoutExerciseId, noteDraft || null);
            noteRef.current?.dismiss();
          }}
        />
      </Sheet>
      <Sheet ref={barRef} snapPoints={['40%']}>
        <Stepper value={barKg} onChange={setBarKg} step={2.5} min={5} max={30} />
        <Button
          title={t('common.save')}
          onPress={() => {
            setExercisePrefs(db, exerciseId, { barKg });
            barRef.current?.dismiss();
          }}
        />
      </Sheet>
      <Sheet ref={supersetRef} snapPoints={['50%']}>
        <Text variant="headline">{t('workout.superset.pickTitle')}</Text>
        {workout?.exercises
          .filter((e) => e.id !== workoutExerciseId)
          .map((e) => {
            const selected = picked.includes(e.id);
            const name = resolveExercise(e.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale)?.name ?? e.exerciseId;
            return (
              <Pressable key={e.id} onPress={() => setPicked((prev) => (selected ? prev.filter((x) => x !== e.id) : [...prev, e.id]))} style={[styles.pickRow, { borderColor: selected ? c.edge : c.line }]}>
                <Text variant="bodySm" style={{ flex: 1 }}>
                  {name}
                </Text>
                <View style={[styles.checkbox, { borderColor: selected ? c.primary : c.line, backgroundColor: selected ? c.primary : 'transparent' }]}>
                  {selected ? <IconCheck size={14} color={c.bg} /> : null}
                </View>
              </Pressable>
            );
          })}
        <Button
          title={t('workout.superset.confirm', { count: picked.length })}
          variant="primary"
          size="md"
          onPress={async () => {
            if (picked.length > 0) await createSuperset([workoutExerciseId, ...picked]);
            supersetRef.current?.dismiss();
            onClose();
          }}
        />
      </Sheet>
      <RestQuickSetSheet ref={restRef} workoutExerciseId={workoutExerciseId} exerciseId={exerciseId} currentTotal={restCurrent} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm, padding: space.lg },
  pickRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: space.md, borderWidth: 1, borderRadius: radius.sm },
  checkbox: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
