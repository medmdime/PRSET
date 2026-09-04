import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/store/toast';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { useRouter } from 'expo-router';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';
import { useLocale } from '@/lib/locale';
import { isValidBar } from '@/domain/settings-ranges';
import { space } from '@/theme/tokens';
import { getSettings, useSettings } from '@/store/settings';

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
  const router = useRouter();
  const locale = useLocale();
  const setExerciseNote = useActiveWorkout((s) => s.setExerciseNote);
  const removeExercise = useActiveWorkout((s) => s.removeExercise);
  const restoreLastRemovedExercise = useActiveWorkout((s) => s.restoreLastRemovedExercise);
  const startSupersetPick = useLoggerUi((s) => s.startSupersetPick);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const noteRef = useRef<SheetHandle>(null);
  const barRef = useRef<SheetHandle>(null);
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
  const workout = useActiveWorkout((s) => s.workout);
  const current = workout?.exercises.find((e) => e.id === workoutExerciseId);
  const isInSuperset = current?.supersetGroup != null;
  const breakSuperset = useActiveWorkout((s) => s.breakSuperset);
  const equipment = resolveExercise(exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale)?.equipment;
  const savedBar = (() => {
    try {
      return getExercisePrefs(db, exerciseId)?.barKg ?? null;
    } catch {
      return null;
    }
  })();
  const initialChoice = savedBar === 20 ? 'b20' : savedBar === 15 ? 'b15' : savedBar === 10 ? 'b10' : savedBar != null ? 'custom' : 'b20';
  const [barChoice, setBarChoice] = useState(initialChoice);
  const [customBar, setCustomBar] = useState(initialChoice === 'custom' && savedBar != null ? String(savedBar).replace('.', ',') : '');
  const customValid = isValidBar(Number(customBar.replace(',', '.')));
  // H-019: a sub-sheet action ends the whole menu, not just the sub-sheet —
  // the host closes a beat after the child so the two native dismissals do
  // not overlap (same 250 ms the routine editor uses in the other direction).
  const closeAll = (child: React.RefObject<SheetHandle | null>) => {
    child.current?.dismiss();
    setTimeout(onClose, 250);
  };
  const saveBar = (kg: number) => {
    setExercisePrefs(db, exerciseId, { barKg: kg });
    closeAll(barRef);
  };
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
        <Button
          title={t('workout.block.supersetCreate')}
          variant="ghost"
          onPress={() => {
            onClose();
            startSupersetPick(workoutExerciseId);
          }}
        />
      )}
      <Button title={t('workout.block.replace')} variant="ghost" onPress={() => router.push({ pathname: '/exercise/pick', params: { mode: 'replace', workoutExerciseId } })} />
      <Button title={t('workout.reorder.title')} variant="ghost" onPress={() => { onClose(); router.push('/logger/reorder'); }} />
      <Button title={t('workout.block.restTimer')} variant="ghost" onPress={() => restRef.current?.present()} />
      {equipment === 'barre' ? (
        <Button title={t('workout.block.barWeight')} variant="ghost" onPress={() => barRef.current?.present()} />
      ) : null}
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
        <Field label={t('workout.block.note')} value={noteDraft} onChangeText={setNoteDraft} placeholder={t('workout.block.notePlaceholder')} inSheet />
        <Button
          title={t('common.save')}
          onPress={async () => {
            await setExerciseNote(workoutExerciseId, noteDraft || null);
            closeAll(noteRef);
          }}
        />
      </Sheet>
      <Sheet ref={barRef} snapPoints={['50%']}>
        <Text variant="headline">{t('workout.block.barWeight')}</Text>
        <Button title={t('workout.block.barOptions.b20')} variant={barChoice === 'b20' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b20'); saveBar(20); }} />
        <Button title={t('workout.block.barOptions.b15')} variant={barChoice === 'b15' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b15'); saveBar(15); }} />
        <Button title={t('workout.block.barOptions.b10')} variant={barChoice === 'b10' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b10'); saveBar(10); }} />
        <Button title={t('workout.block.barOptions.custom')} variant={barChoice === 'custom' ? 'secondary' : 'ghost'} onPress={() => setBarChoice('custom')} />
        {barChoice === 'custom' ? (
          <Field
            value={customBar}
            onChangeText={setCustomBar}
            keyboardType="decimal-pad"
            inSheet
            error={customBar !== '' && !customValid ? t('errors.invalidNumber') : undefined}
          />
        ) : null}
        {barChoice === 'custom' ? (
          <Button title={t('common.save')} disabled={!customValid} onPress={() => saveBar(Number(customBar.replace(',', '.')))} />
        ) : null}
      </Sheet>
      <RestQuickSetSheet ref={restRef} workoutExerciseId={workoutExerciseId} exerciseId={exerciseId} currentTotal={restCurrent} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm, padding: space.lg },
});
