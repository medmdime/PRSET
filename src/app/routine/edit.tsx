// Routine editor route (spec 04.2). Thin: fields + DragList of
// RoutineBlock (superset groups move as one) + add-exercise. Header
// actions live in the compact native header (H-013); Target sheet below.

import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { headerActions } from '@/components/navigation/header-actions';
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
  // Local text drafts: keystrokes stay native-local, the store commits on blur
  // (and is flushed before save) so every keystroke stops re-rendering the list (G-060).
  const [titleLocal, setTitleLocal] = useState<string | null>(null);
  const [noteLocal, setNoteLocal] = useState<string | null>(null);
  // Drop stale keystroke drafts when another routine opens on the same instance (G-060).
  const [draftKey, setDraftKey] = useState(id);
  if (draftKey !== id) {
    setDraftKey(id);
    setTitleLocal(null);
    setNoteLocal(null);
  }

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
  const titleValue = titleLocal ?? draft.title;
  const noteValue = noteLocal ?? draft.note ?? '';
  const commitTitle = () => {
    if (titleLocal != null) {
      useRoutineEditor.getState().setTitle(titleLocal);
      setTitleLocal(null);
    }
  };
  const commitNote = () => {
    if (noteLocal != null) {
      useRoutineEditor.getState().setNote(noteLocal || null);
      setNoteLocal(null);
    }
  };
  const canSave = titleValue.trim().length > 0 && draft.exercises.length > 0;
  const onCancel = () => {
    if (!draft.dirty) return router.back();
    confirm({ title: t('routines.editor.discardTitle'), body: t('routines.editor.discardBody'), confirmLabel: t('routines.editor.discard'), cancelLabel: t('common.cancel') }).then((ok) => {
      if (ok) router.back();
    });
  };
  const onSave = () => {
    // Flush pending blur drafts so save never loses the in-focus keystrokes.
    if (titleLocal != null) useRoutineEditor.getState().setTitle(titleLocal);
    if (noteLocal != null) useRoutineEditor.getState().setNote(noteLocal || null);
    const nextTitle = titleLocal ?? draft.title;
    setTitleLocal(null);
    setNoteLocal(null);
    if (!nextTitle.trim()) {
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
    <>
    {/* H-013: compact editor header — Annuler / Enregistrer live in the
        native header instead of the custom ModalHeader. */}
    <Stack.Screen
      options={{
        title: id ? t('routines.editor.editTitle') : t('routines.editor.newTitle'),
        ...headerActions({
          left: [{ kind: 'text', label: t('common.cancel'), onPress: onCancel }],
          right: [{ kind: 'text', role: 'confirm', variant: 'success', label: t('common.save'), disabled: !canSave, onPress: onSave }],
        }),
      }}
    />
    <Screen fixed>
      <ScrollView contentContainerStyle={styles.content}>
        <Field label={t('routines.editor.titlePlaceholder')} value={titleValue} onChangeText={(v) => { setTitleLocal(v); setTitleError(false); }} onBlur={commitTitle} placeholder={t('routines.editor.titlePlaceholder')} maxLength={60} error={titleError ? t('routines.editor.errorTitle') : undefined} />
        <Field label={t('routines.editor.notePlaceholder')} value={noteValue} onChangeText={setNoteLocal} onBlur={commitNote} placeholder={t('routines.editor.notePlaceholder')} multiline maxLength={500} />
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
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingBottom: space.xxl },
});
