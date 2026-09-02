import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { showToast } from '@/store/toast';
import { useActiveWorkout } from '@/store/active-workout';
import { useRouter } from 'expo-router';
import { setExercisePrefs } from '@/db/repo/exercises';
import { db } from '@/db/client';
import { Stepper } from '@/components/ui/Stepper';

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
  const setExerciseNote = useActiveWorkout((s) => s.setExerciseNote);
  const removeExercise = useActiveWorkout((s) => s.removeExercise);
  const noteRef = useRef<SheetHandle>(null);
  const barRef = useRef<SheetHandle>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [barKg, setBarKg] = useState(20);
  return (
    <View style={styles.container}>
      <Button title={t('workout.block.note')} variant="ghost" onPress={() => noteRef.current?.present()} />
      <Button title={t('workout.block.supersetCreate')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button title={t('workout.block.replace')} variant="ghost" onPress={() => router.push(`/logger/pick-exercise?mode=replace&workoutExerciseId=${workoutExerciseId}` as never)} />
      <Button title={t('workout.reorder.title')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button title={t('workout.block.restTimer')} variant="ghost" onPress={() => showToast({ message: t('common.soon') })} />
      <Button title={t('workout.block.barWeight')} variant="ghost" onPress={() => barRef.current?.present()} />
      <Button
        title={t('workout.block.remove')}
        variant="ghost"
        onPress={async () => {
          onClose();
          await removeExercise(workoutExerciseId);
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
            setExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId, { barKg });
            barRef.current?.dismiss();
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, padding: 16 },
});
