import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { db } from '@/db/client';
import { routineFromWorkout } from '@/db/repo/routines';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export interface SaveRoutineSheetHandle {
  open: (workoutId: string, defaultTitle: string) => void;
}

/** « Enregistrer comme routine » (T-024): asks for a title, creates the routine, toast with « Voir ». */
export const SaveRoutineSheet = forwardRef<SaveRoutineSheetHandle>(function SaveRoutineSheet(_, ref) {
  const { t } = useTranslation();
  const router = useRouter();
  const sheetRef = useRef<SheetHandle>(null);
  const [workoutId, setWorkoutId] = useState<string | null>(null);
  const [title, setTitle] = useState('');

  useImperativeHandle(ref, () => ({
    open: (id, defaultTitle) => {
      setWorkoutId(id);
      setTitle(defaultTitle);
      sheetRef.current?.present();
    },
  }));

  const onSave = () => {
    if (!workoutId) return;
    const name = title.trim();
    const routine = routineFromWorkout(db, workoutId, name ? name : undefined);
    sheetRef.current?.dismiss();
    showToast({
      message: t('workout.saveAsRoutine.done'),
      action: { label: t('workout.saveAsRoutine.view'), onPress: () => router.push({ pathname: '/routine/[id]', params: { id: routine.id } }) },
    });
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['40%']} title={t('workout.saveAsRoutine.title')}>
      <View style={styles.body}>
        <Field value={title} onChangeText={setTitle} placeholder={t('workout.saveAsRoutine.placeholder')} maxLength={60} inSheet returnKeyType="done" onSubmitEditing={onSave} />
        <Button title={t('common.save')} variant="primary" size="lg" haptic="light" onPress={onSave} />
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  body: { gap: space.md },
});
