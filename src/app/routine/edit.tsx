// Routine editor route (spec 04.2). Thin: fields + DragList of
// RoutineBlock (superset groups move as one) + add-exercise. Header
// actions live in the `Screen` accessory row; Target sheet below.

import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { DragList } from '@/components/ui/DragList';
import { RoutineBlock } from '@/components/routines/editor/RoutineBlock';
import { TargetSheet, type TargetSheetHandle } from '@/components/routines/editor/TargetSheet';
import { db } from '@/db/client';
import { confirm } from '@/store/dialog';
import { useRoutineEditor } from '@/store/routine-editor';
import { showToast } from '@/store/toast';
import { screenMargin, space } from '@/theme/tokens';

export default function RoutineEditScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id as string | undefined;
  const draft = useRoutineEditor((s) => s.draft);
  const targetRef = useRef<TargetSheetHandle>(null);
  const [titleError, setTitleError] = useState(false);

  useEffect(() => {
    useRoutineEditor.getState().load(db, id ?? null);
    return () => useRoutineEditor.getState().reset();
  }, [id]);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!useRoutineEditor.getState().draft?.dirty) return;
      e.preventDefault();
      confirm({ title: t('routines.editor.discardTitle'), body: t('routines.editor.discardBody'), confirmLabel: t('routines.editor.discard'), cancelLabel: t('common.cancel') }).then((ok) => {
        if (ok) navigation.dispatch(e.data.action);
      });
    });
    return unsub;
  }, [navigation, t]);

  if (!draft) return null;
  const canSave = draft.title.trim().length > 0 && draft.exercises.length > 0;
  const onCancel = () => {
    if (!draft.dirty) return router.back();
    confirm({ title: t('routines.editor.discardTitle'), body: t('routines.editor.discardBody'), confirmLabel: t('routines.editor.discard'), cancelLabel: t('common.cancel') }).then((ok) => {
      if (ok) router.back();
    });
  };
  const onSave = () => {
    if (!draft.title.trim()) {
      setTitleError(true);
      return;
    }
    try {
      useRoutineEditor.getState().save(db);
      showToast({ message: t('routines.toast.saved') });
      router.back();
    } catch (e) {
      showToast({ message: (e as Error).message });
    }
  };

  return (
    <Screen
      fixed
      title={id ? t('routines.editor.editTitle') : t('routines.editor.newTitle')}
      accessory={
        <View style={styles.accessory}>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={onCancel} />
          <Button title={t('common.save')} variant="success" size="sm" disabled={!canSave} onPress={onSave} />
        </View>
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Field label={t('routines.editor.titlePlaceholder')} value={draft.title} onChangeText={(v) => { setTitleError(false); useRoutineEditor.getState().setTitle(v); }} placeholder={t('routines.editor.titlePlaceholder')} maxLength={60} error={titleError ? t('routines.editor.errorTitle') : undefined} />
        <Field label={t('routines.editor.notePlaceholder')} value={draft.note ?? ''} onChangeText={(v) => useRoutineEditor.getState().setNote(v || null)} placeholder={t('routines.editor.notePlaceholder')} multiline maxLength={500} />
        {draft.exercises.length === 0 ? (
          <EmptyState title={t('routines.editor.emptyExercises')} />
        ) : (
          <DragList
            data={draft.exercises}
            keyExtractor={(e) => e.localId}
            chunkOf={(e) => (e.supersetGroup != null ? `ss-${e.supersetGroup}` : e.localId)}
            onReorder={(ids) => useRoutineEditor.getState().reorder(ids)}
            renderItem={({ item }) => <RoutineBlock localId={item.localId} onOpenTarget={(lid, sid) => targetRef.current?.present(lid, sid)} />}
          />
        )}
        <Button title={t('workout.addExercise')} variant="secondary" size="md" onPress={() => router.push({ pathname: '/exercise/pick', params: { mode: 'routine' } })} />
      </ScrollView>
      <TargetSheet ref={targetRef} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  accessory: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingBottom: space.xxl },
});
