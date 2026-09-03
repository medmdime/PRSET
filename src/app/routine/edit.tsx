import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useRoutineEditor } from '@/store/routine-editor';
import { showToast } from '@/store/toast';
import { confirm } from '@/store/dialog';

export default function RoutineEditScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id as string | undefined;
  const draft = useRoutineEditor((s) => s.draft);
  const load = useRoutineEditor((s) => s.load);
  const setTitle = useRoutineEditor((s) => s.setTitle);
  const setNote = useRoutineEditor((s) => s.setNote);
  const addExercises = useRoutineEditor((s) => s.addExercises);
  const removeExercise = useRoutineEditor((s) => s.removeExercise);
  const addSet = useRoutineEditor((s) => s.addSet);
  const save = useRoutineEditor((s) => s.save);
  const reset = useRoutineEditor((s) => s.reset);

  useEffect(() => {
    load(id ?? null);
    return () => reset();
  }, [id, load, reset]);

  useEffect(() => {
    const sub = router as unknown as { addListener?: (ev: string, cb: () => boolean) => () => void };
    if (!sub.addListener) return;
    const unsub = sub.addListener('beforeRemove', () => {
      if (draft?.dirty) {
        confirm({ title: t('routines.editor.discardTitle'), body: t('routines.editor.discardBody'), confirmLabel: t('routines.editor.discard'), cancelLabel: t('common.cancel') }).then((ok) => {
          if (ok) router.back();
        });
        return false;
      }
      return true;
    });
    return unsub;
  }, [draft?.dirty, router, t]);

  if (!draft) return null;

  const onSave = () => {
    if (!draft.title.trim()) {
      showToast({ message: t('routines.editor.errorTitle') });
      return;
    }
    if (draft.exercises.length === 0) {
      showToast({ message: t('routines.editor.emptyExercises') });
      return;
    }
    try {
      const newId = save();
      showToast({ message: t('routines.toast.saved') });
      router.replace(`/routine/${newId}` as never);
    } catch (e) {
      showToast({ message: (e as Error).message });
    }
  };

  return (
    <Screen title={id ? t('routines.editor.editTitle') : t('routines.editor.newTitle')}>
      <ScrollView contentContainerStyle={styles.content}>
        <Field label={t('routines.editor.titlePlaceholder')} value={draft.title} onChangeText={setTitle} placeholder={t('routines.editor.titlePlaceholder')} />
        <Field label={t('routines.editor.notePlaceholder')} value={draft.note ?? ''} onChangeText={(v) => setNote(v || null)} placeholder={t('routines.editor.notePlaceholder')} />
        {draft.exercises.map((ex) => (
          <View key={ex.localId} style={styles.block}>
            <Text variant="headline">{ex.exerciseId}</Text>
            <Text variant="caption" tone="t3">
              {ex.sets.length} sets
            </Text>
            <Button title={t('common.delete')} variant="ghost" size="sm" onPress={() => removeExercise(ex.localId)} />
            <Button title={t('routines.editor.addSet', { defaultValue: '+ Add set' })} variant="ghost" size="sm" onPress={() => addSet(ex.localId)} />
          </View>
        ))}
        <Button title={t('routines.editor.emptyExercises')} variant="secondary" size="md" onPress={() => router.push('/exercise/pick?mode=routine' as never)} />
        <View style={styles.footer}>
          <Button title={t('common.cancel')} variant="ghost" size="md" onPress={async () => {
            if (draft.dirty) {
              const ok = await confirm({ title: t('routines.editor.discardTitle'), body: t('routines.editor.discardBody'), confirmLabel: t('routines.editor.discard') });
              if (!ok) return;
            }
            router.back();
          }} />
          <Button title={t('common.save')} variant="primary" size="md" onPress={onSave} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16 },
  block: { gap: 8, padding: 12, borderWidth: 1, borderRadius: 12 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
});
