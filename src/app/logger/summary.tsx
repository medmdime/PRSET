import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';

import { HeaderActions } from '@/components/navigation/header-actions';
import { Button } from '@/components/ui/Button';
import { AppBackground } from '@/components/ui/AppBackground';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { UpdateRoutineSheet } from '@/components/logger/UpdateRoutineSheet';
import { SummaryPhotos } from '@/components/logger/summary/SummaryPhotos';
import { SummaryRecords, type SummaryRecordItem } from '@/components/logger/summary/SummaryRecords';
import { SummaryStats } from '@/components/logger/summary/SummaryStats';
import { SummaryVisibility } from '@/components/logger/summary/SummaryVisibility';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { getBestsFor } from '@/db/repo/records';
import * as routinesRepo from '@/db/repo/routines';
import * as workoutsRepo from '@/db/repo/workouts';
import { enqueueWorkout, processQueue, updateActivity } from '@/integrations/strava/queue';
import { onWorkoutSaved } from '@/integrations/health/sync';
import { formatChrono, formatNumber, isWorkingSet, kgToUnit, workoutDurationS, workoutVolumeKg } from '@/domain/calc';
import { muscleHeat } from '@/domain/muscle-load';
import { detectRecords, musclesOf } from '@/domain/records';
import type { Muscle, PrKind, Visibility } from '@/domain/enums';
import { useReturnToTabs } from '@/hooks/use-return-to-tabs';
import { setSummaryMounted } from '@/lib/finish-flow';
import { haptics } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { summaryDestination } from '@/lib/summary-destination';
import { useLocale } from '@/lib/locale';
import { useActiveWorkout, type SummaryDraft } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { notifyWorkoutSaved } from '@/sync/triggers';
import { space } from '@/theme/tokens';

type SheetState = { name: string; diffs: { exerciseId: string; name: string; from: string; to: string }[]; routineId: string; workoutId: string };

export default function SummaryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const returnToTabs = useReturnToTabs();
  const liveWorkout = useActiveWorkout((s) => s.workout);
  const liveDraft = useActiveWorkout((s) => s.summaryDraft);
  // Saving empties the store (no active workout, no draft). The screen keeps
  // what it was showing until it leaves: without it the page went blank, and
  // the routine-update sheet that follows a save was never drawn.
  const [kept, setKept] = useState<{ workout: workoutsRepo.WorkoutTree; draft: SummaryDraft } | null>(null);
  const workout = liveWorkout ?? kept?.workout ?? null;
  const draft = liveDraft ?? kept?.draft ?? null;
  const setDraft = useActiveWorkout((s) => s.setSummaryDraft);
  const finish = useActiveWorkout((s) => s.finish);
  const mode = useActiveWorkout((s) => s.mode);
  const saveEdit = useActiveWorkout((s) => s.saveEdit);
  const unit = useSettings((s) => s.weightUnit);
  const stravaConnected = useSettings((s) => s.stravaConnected);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [saving, setSaving] = useState(false);
  // Set once the workout is saved: the screen is on its way out.
  const [saved, setSaved] = useState(false);
  // Re-entrancy guard of the save: `saving` is state, so two presses in the
  // same frame (header button and dock button) would both read it as false.
  const savingRef = useRef(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [doneCount, setDoneCount] = useState(0);
  // G-058: title/description keystrokes live in SummaryTextInputs (local
  // state, pushed to setDraft on blur). The ref mirrors the latest values so
  // onSave can commit them even if the fields never blurred; null = untouched.
  const textRef = useRef<{ title: string | null; description: string | null }>({ title: null, description: null });
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const customs = useMemo(() => (custom ?? []) as unknown as typeof exercises.$inferSelect[], [custom]);
  // The finish flow opens one summary at a time: it asks this screen whether it is there.
  useEffect(() => {
    setSummaryMounted(true);
    return () => setSummaryMounted(false);
  }, []);
  useEffect(() => {
    // The workout went away under the summary (abandoned elsewhere): nothing to save.
    if (!liveWorkout && !saving && !saved) router.back();
    else if (liveWorkout && !liveDraft) useActiveWorkout.getState().prepareSummary();
  }, [liveWorkout, liveDraft, router, saving, saved]);
  const views = useMemo(() => (workout?.exercises ?? []).map((we) => resolveExercise(we.exerciseId, customs, locale)).filter((v) => v != null), [workout, customs, locale]);
  const { primary, secondary } = useMemo(() => musclesOf(views.map((v) => ({ primaryMuscle: v.primaryMuscle as Muscle, secondaryMuscles: (v.secondaryMuscles ?? []) as Muscle[] }))), [views]);
  // Muscles worked, by share of the validated working sets: the most worked
  // muscle is the strongest red, secondary muscles count half.
  const heat = useMemo(() => {
    const items = (workout?.exercises ?? []).flatMap((we) => {
      const view = resolveExercise(we.exerciseId, customs, locale);
      if (!view) return [];
      const sets = we.sets.filter((s) => isWorkingSet({ setType: s.setType as 'N', completed: !!s.completed, weightKg: s.weightKg, reps: s.reps })).length;
      return [{ primaryMuscle: view.primaryMuscle as Muscle, secondaryMuscles: (view.secondaryMuscles ?? []) as Muscle[], sets }];
    });
    const levels = muscleHeat(items);
    return Object.keys(levels).length > 0 ? levels : undefined;
  }, [workout, customs, locale]);
  const records: SummaryRecordItem[] = useMemo(() => {
    if (!workout) return [];
    const out: SummaryRecordItem[] = [];
    // G-057: one batched bests query for all blocks, indexed by exercise id.
    let bestsByExercise: Record<string, import('@/domain/records').ExerciseBests> = {};
    try {
      bestsByExercise = getBestsFor(db, workout.exercises.map((we) => we.exerciseId), { excludeWorkoutId: workout.id });
    } catch {
      return out;
    }
    for (const we of workout.exercises) {
      const view = resolveExercise(we.exerciseId, customs, locale);
      const likes = we.sets.map((s) => ({ setType: s.setType as 'N', completed: !!s.completed, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM }));
      const bests = bestsByExercise[we.exerciseId];
      if (!bests) continue;
      try {
        for (const h of detectRecords(likes, view?.measureType ?? 'weight_reps', bests))
          out.push({ exerciseId: we.exerciseId, exerciseName: view?.name ?? we.exerciseId, kind: h.kind as PrKind, value: h.kind === 'reps_at_weight' ? h.value : h.kind === 'session_volume' ? h.value : h.value, previous: h.previous ?? null, weightKg: h.weightKg ?? null });
      } catch { /* bests unavailable */ }
    }
    return out;
  }, [workout, customs, locale]);
  const durationS = workoutDurationS(draft?.startedAt ?? 0, draft?.endedAt ?? 0);
  const volumeKg = workoutVolumeKg((workout?.exercises ?? []).flatMap((we) => we.sets.map((s) => ({ set: { setType: s.setType as 'N', completed: !!s.completed, weightKg: s.weightKg, reps: s.reps }, measureType: 'weight_reps' as const }))));
  if (!draft) return null;
  const go = (list: number, wid?: string) => {
    // Spec 03 §3.10b save sequence: records → celebration (it takes the
    // summary's place in the logger stack); no records → back on the tabs,
    // then the saved workout's detail over them; no id → the Séance hub.
    const dest = summaryDestination(list, wid ?? doneId ?? sheet?.workoutId ?? null);
    if (dest.route === 'celebration') router.replace({ pathname: '/logger/celebration', params: { workoutId: dest.workoutId } });
    else if (dest.route === 'detail') { const id = dest.workoutId; returnToTabs(() => router.push({ pathname: '/workout/[id]', params: { id } })); }
    else returnToTabs(() => router.navigate('/(tabs)/(workout)/workout'));
    showToast({ message: t('workout.summary.savedToast') });
  };
  const onSave = async () => {
    if (savingRef.current || !liveWorkout) return;
    savingRef.current = true;
    const failed = () => {
      // Nothing was saved: the workout is still active, the summary stays.
      savingRef.current = false;
      setSaving(false);
      showToast({ message: t('common.error') });
    };
    // Push the buffered text to the store before reading the draft.
    // An untouched box keeps the draft value (null stays null, never '').
    const title = textRef.current.title ?? draft.title;
    const rawDescription = textRef.current.description ?? draft.description;
    const description = rawDescription === '' ? null : rawDescription;
    setDraft({ title, description });
    setKept({ workout: liveWorkout, draft: { ...draft, title, description } });
    setSaving(true);
    haptics.medium();
    // Edit mode (T-024): persist the in-memory draft, recompute silently
    // (records recalculated, no celebration), toast, back to the detail.
    if (mode === 'edit') {
      let updated: Awaited<ReturnType<typeof saveEdit>>;
      try {
        updated = await saveEdit({ title, description, visibility: draft.visibility, startedAt: draft.startedAt, endedAt: draft.endedAt });
      } catch {
        failed();
        return;
      }
      setSaved(true);
      for (const uri of draft.photos) { try { workoutsRepo.addWorkoutPhoto(db, updated.id, uri); } catch { /* photo skipped */ } }
      // Push title/description edits to Strava when published (spec 16.8).
      // Fire-and-forget: an edit never fails because of Strava.
      void updateActivity(db, updated.id).catch(() => {});
      setSaving(false);
      showToast({ message: t('workout.edit.saved') });
      returnToTabs(() => router.push({ pathname: '/workout/[id]', params: { id: updated.id } }));
      return;
    }
    let res: Awaited<ReturnType<typeof finish>>;
    try {
      res = await finish({ title, description, visibility: draft.visibility, startedAt: draft.startedAt, endedAt: draft.endedAt });
    } catch {
      failed();
      return;
    }
    setSaved(true);
    // Drive backup follows ~30 s later, off the critical path (T-082).
    notifyWorkoutSaved();
    for (const uri of draft.photos) { try { workoutsRepo.addWorkoutPhoto(db, res.workout.id, uri); } catch { /* photo skipped */ } }
    // Strava publish queue (T-101): enqueue when the guards pass, then drain.
    // Never blocks the save flow: processQueue swallows its own errors.
    try {
      await enqueueWorkout(db, res.workout.id, draft.publishToStrava);
      void processQueue(db).catch(() => {});
    } catch { /* offline now: the AppState trigger retries on foreground */ }
    // Health write (T-113): strength session with duration + estimated kcal.
    // Fire-and-forget: Health never fails the save flow.
    void onWorkoutSaved(db, res.workout.id).catch(() => {});
    const rid = liveWorkout.routineId;
    if (rid) {
      try {
        const diffs = routinesRepo.routineTargetsDiff(db, rid, res.workout.id);
        if (diffs.length > 0) {
          const routine = routinesRepo.getRoutine(db, rid);
          setSheet({ name: routine?.title ?? 'Routine', diffs: diffs.map((d) => ({ exerciseId: d.exerciseId, name: resolveExercise(d.exerciseId, customs, locale)?.name ?? d.exerciseId, from: d.from.weightKg != null ? `${formatNumber(kgToUnit(d.from.weightKg, unit), 'fr', 2)} ${unit}` : '—', to: d.to.weightKg != null ? `${formatNumber(kgToUnit(d.to.weightKg, unit), 'fr', 2)} ${unit}` : '—' })), routineId: rid, workoutId: res.workout.id });
          setDoneId(res.workout.id); setDoneCount((res.records as unknown[]).length); setSaving(false); return;
        }
      } catch { /* no diff */ }
    }
    setDoneId(res.workout.id); setDoneCount((res.records as unknown[]).length); setSaving(false); go((res.records as unknown[]).length, res.workout.id);
  };
  const pickPhotos = async (camera: boolean) => {
    const p = await import('expo-image-picker');
    const r = camera ? await p.launchCameraAsync({ quality: 0.8, allowsEditing: false }) : await p.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: 3 - draft.photos.length });
    if (r.canceled) return;
    const next = [...draft.photos];
    for (const a of r.assets ?? []) {
      if (next.length >= 3) break;
      try { const { File, Directory, Paths } = await import('expo-file-system'); const dir = new Directory(Paths.document, 'photos'); if (!dir.exists) dir.create(); const dest = new File(dir, `${newId()}.jpg`); new File(a.uri).copy(dest); next.push(dest.uri); }
      catch { next.push(a.uri); }
    }
    setDraft({ photos: next });
  };
  return (
    <>
    {/* H-013: native header carries the title + Enregistrer (the custom
        title row with its separate Retour button is gone — the native back
        chevron returns to the logger). J-001: the root app background shows
        through the transparent surface. */}
    <HeaderActions right={[{ kind: 'text', role: 'confirm', label: t('common.save'), onPress: onSave, disabled: saving, loading: saving }]} />
    <Screen>
      <SummaryTextInputs kind="title" initialTitle={draft.title} initialDescription={draft.description ?? ''} textRef={textRef} />
      <Pressable onPress={() => setPicker('start')} accessibilityRole="button" style={styles.dateRow}>
        <Text variant="caption">
          {t('workout.summary.dateTime', {
            date: format(new Date(draft.startedAt), 'd MMM yyyy', { locale: locale === 'en' ? enUS : fr }),
            time: `${format(new Date(draft.startedAt), 'HH:mm', { locale: locale === 'en' ? enUS : fr })} → ${format(new Date(draft.endedAt), 'HH:mm', { locale: locale === 'en' ? enUS : fr })}`,
          })}{' '}
          ▾
        </Text>
      </Pressable>
      <Pressable onPress={() => setPicker('end')} accessibilityRole="button">
        <Text variant="caption">{t('workout.summary.durationEdit', { time: formatChrono(durationS) })} ▾</Text>
      </Pressable>
      {picker ? <DateTimePicker value={new Date(picker === 'start' ? draft.startedAt : draft.endedAt)} mode="datetime" onValueChange={(_, d) => { setDraft(picker === 'start' ? { startedAt: d.getTime() } : { endedAt: d.getTime() }); setPicker(null); }} onDismiss={() => setPicker(null)} /> : null}
      <SummaryStats durationS={durationS} volumeKg={volumeKg} recordCount={records.length} unit={unit} />
      <SummaryRecords items={records} unit={unit} />
      <Card><Text variant="micro" tone="t3">{t('workout.summary.muscles')}</Text>{primary.length > 0 ? <View style={styles.silhouette}><Silhouette primary={primary} secondary={secondary} heat={heat} width={240} legend /></View> : <View style={styles.chips}>{[...primary, ...secondary].map((m) => <Chip key={m} label={t(`muscles.${m}`)} />)}</View>}</Card>
      <SummaryTextInputs kind="description" initialTitle={draft.title} initialDescription={draft.description ?? ''} textRef={textRef} />
      <SummaryPhotos photos={draft.photos} onPick={(source) => pickPhotos(source === 'camera')} onRemove={(i) => setDraft({ photos: draft.photos.filter((_, x) => x !== i) })} />
      {/* Strava toggle is inside SummaryVisibility, rendered only when stravaConnected */}
      <SummaryVisibility visibility={draft.visibility} onChange={(v: Visibility) => setDraft({ visibility: v })} publishToStrava={draft.publishToStrava} onPublishChange={(v) => setDraft({ publishToStrava: v })} stravaConnected={stravaConnected} />
      <Button title={t('workout.summary.save')} variant="primary" size="lg" onPress={onSave} disabled={saving} loading={saving} />
      {/* Always mounted, opened by `open`: see UpdateRoutineSheet. */}
      <UpdateRoutineSheet
        open={sheet != null}
        routineName={sheet?.name ?? ''}
        diffs={sheet?.diffs ?? []}
        onConfirm={() => { if (!sheet) return; try { routinesRepo.applyWorkoutToRoutine(db, sheet.routineId, sheet.workoutId); } catch { /* keep */ } const w = sheet.workoutId; setSheet(null); go(doneCount, w); }}
        onCancel={() => { if (!sheet) return; const w = doneId ?? sheet.workoutId; setSheet(null); go(doneCount, w); }}
      />
    </Screen>
    {/* J-001: modals that present on their own carry their own background
        copy. It sits behind the content so `Screen` stays the first
        descendant and the large native title keeps collapsing. */}
    <View pointerEvents="none" style={styles.behind}>
      <AppBackground />
    </View>
    </>
  );
}

const styles = StyleSheet.create({
  behind: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dateRow: { padding: space.md },
  chips: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  silhouette: { alignItems: 'center', paddingTop: space.sm },
});

/**
 * G-058: title/description in local state, pushed to setDraft on blur and
 * (via textRef) before save — keystrokes re-render only these fields, not
 * the records/stats/silhouette tree above the fold.
 */
function SummaryTextInputs({
  kind,
  initialTitle,
  initialDescription,
  textRef,
}: {
  kind: 'title' | 'description';
  initialTitle: string;
  initialDescription: string;
  textRef: React.MutableRefObject<{ title: string | null; description: string | null }>;
}) {
  const { t } = useTranslation();
  const setDraft = useActiveWorkout((s) => s.setSummaryDraft);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  if (kind === 'title') {
    return (
      <Field
        value={title}
        onChangeText={(v) => {
          setTitle(v);
          textRef.current.title = v;
        }}
        onBlur={() => setDraft({ title })}
        placeholder={t('workout.summary.titlePlaceholder')}
      />
    );
  }
  return (
    <>
      <Field
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          textRef.current.description = v;
        }}
        onBlur={() => setDraft({ description })}
        placeholder={t('workout.summary.description')}
        multiline
        maxLength={500}
      />
      <Text variant="caption" tone="t3">
        {t('workout.summary.counter', { n: String(description.length) })}
      </Text>
    </>
  );
}
