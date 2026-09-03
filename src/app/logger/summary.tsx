import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { UpdateRoutineSheet } from '@/components/logger/UpdateRoutineSheet';
import { formatChrono, formatNumber, formatWeight, kgToUnit, workoutDurationS, workoutVolumeKg } from '@/domain/calc';
import { detectRecords } from '@/domain/records';
import { getBests } from '@/db/repo/records';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { resolveExercise } from '@/catalog/index';
import { useActiveWorkout } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import * as routinesRepo from '@/db/repo/routines';
import * as workoutsRepo from '@/db/repo/workouts';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { showToast } from '@/store/toast';

export default function SummaryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  const summaryDraft = useActiveWorkout((s) => s.summaryDraft);
  const setSummaryDraft = useActiveWorkout((s) => s.setSummaryDraft);
  const finish = useActiveWorkout((s) => s.finish);
  const weightUnit = useSettings((s) => s.weightUnit);
  const defaultVisibility = useSettings((s) => s.defaultVisibility);
  const stravaAuto = useSettings((s) => s.stravaAutoPublish);
  const [showDate, setShowDate] = useState(false);
  const [showRoutineSheet, setShowRoutineSheet] = useState<{ name: string; diffs: { exerciseId: string; name: string; from: string; to: string }[]; routineId: string; workoutId: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [finishedWorkoutId, setFinishedWorkoutId] = useState<string | null>(null);
  const [finishedRecords, setFinishedRecords] = useState<{ kind: string }[]>([]);
  const [savedWorkout, setSavedWorkout] = useState<typeof workout>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));

  const records = useMemo(() => {
    if (!workout) return [] as { exerciseId: string; kind: string; value: number }[];
    const all: { exerciseId: string; kind: string; value: number }[] = [];
    for (const we of workout.exercises) {
      const mt = (() => {
        try {
          return resolveExercise(we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr')?.measureType ?? 'weight_reps';
        } catch {
          return 'weight_reps';
        }
      })();
      const likes = we.sets.map((s) => ({ setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps, durationS: s.durationS, distanceM: s.distanceM }));
      try {
        const bests = getBests(db as unknown as import('@/db/types').AppDb, we.exerciseId, { excludeWorkoutId: workout.id });
        const hits = detectRecords(likes, mt as import('@/domain/enums').MeasureType, bests);
        for (const h of hits) all.push({ exerciseId: we.exerciseId, kind: h.kind, value: 0 });
      } catch {}
    }
    return all;
  }, [workout, custom]);

  useEffect(() => {
    if (!workout && !saving && !showRoutineSheet && !finishedWorkoutId) router.back();
    else if (workout && !summaryDraft) useActiveWorkout.getState().prepareSummary();
  }, [workout, summaryDraft, router, saving, showRoutineSheet, finishedWorkoutId]);

  if (!summaryDraft) return null;
  const effectiveWorkout = workout ?? savedWorkout;
  if (!effectiveWorkout && !finishedWorkoutId && !showRoutineSheet) return null;

  const durationS = workoutDurationS(summaryDraft.startedAt, summaryDraft.endedAt);
  const volumeSets = (effectiveWorkout?.exercises ?? []).flatMap((we) => {
    const mt = (() => {
      try {
        return resolveExercise(we.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr')?.measureType ?? 'weight_reps';
      } catch {
        return 'weight_reps';
      }
    })();
    return we.sets.map((s) => ({
      set: { setType: s.setType as import('@/domain/enums').SetType, completed: !!s.completed, weightKg: s.weightKg, reps: s.reps },
      measureType: mt as import('@/domain/enums').MeasureType,
    }));
  });
  const volumeKg = workoutVolumeKg(volumeSets);

  const onSave = async () => {
    if (saving) return;
    if (!effectiveWorkout) return;
    setSaving(true);
    haptics.medium();
    const hasValidated = effectiveWorkout.exercises.some((we) => we.sets.some((s) => s.completed));
    if (!hasValidated) {
      const { confirm } = await import('@/store/dialog');
      const ok = await confirm({ title: t('workout.summary.noSets.title', { defaultValue: 'Aucune série validée' }), body: t('workout.summary.noSets.body', { defaultValue: 'Enregistrer quand même ?' }), confirmLabel: t('common.save'), cancelLabel: t('common.cancel') });
      if (!ok) {
        setSaving(false);
        return;
      }
    }
    const savingRoutineId = effectiveWorkout.routineId;
    setSavedWorkout(effectiveWorkout);
    const res = await finish({
      title: summaryDraft.title,
      description: summaryDraft.description,
      visibility: summaryDraft.visibility,
      startedAt: summaryDraft.startedAt,
      endedAt: summaryDraft.endedAt,
    });
    for (const uri of summaryDraft.photos) {
      try {
        workoutsRepo.addWorkoutPhoto(db as unknown as import('@/db/types').AppDb, res.workout.id, uri);
      } catch {}
    }
    if (savingRoutineId) {
      try {
        const diffs = routinesRepo.routineTargetsDiff(db as unknown as import('@/db/types').AppDb, savingRoutineId, res.workout.id);
        if (diffs.length > 0) {
          const routine = routinesRepo.getRoutine(db as unknown as import('@/db/types').AppDb, savingRoutineId);
          const mapped = diffs.map((d) => {
            const name = (() => {
              try {
                return resolveExercise(d.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr')?.name ?? d.exerciseId;
              } catch {
                return d.exerciseId;
              }
            })();
            const from = d.from.weightKg != null ? formatNumber(kgToUnit(d.from.weightKg, weightUnit), 'fr', 2) + ` ${weightUnit}` : `${d.from.repsMin ?? '—'}`;
            const to = d.to.weightKg != null ? formatNumber(kgToUnit(d.to.weightKg, weightUnit), 'fr', 2) + ` ${weightUnit}` : `${d.to.reps ?? '—'}`;
            return { exerciseId: d.exerciseId, name, from, to };
          });
          setShowRoutineSheet({ name: routine?.title ?? 'Routine', diffs: mapped, routineId: savingRoutineId, workoutId: res.workout.id });
          setFinishedWorkoutId(res.workout.id);
          setFinishedRecords(res.records as unknown as { kind: string }[]);
          setSaving(false);
          return;
        }
      } catch {}
    }
    setFinishedWorkoutId(res.workout.id);
    setFinishedRecords(res.records as unknown as { kind: string }[]);
    setSaving(false);
    completeNavigation(res.records as unknown as { kind: string }[], res.workout.id);
  };

  const completeNavigation = (recordsList: { kind: string }[], workoutId?: string) => {
    const targetId = workoutId ?? finishedWorkoutId ?? showRoutineSheet?.workoutId;
    if (recordsList.length > 0 && targetId) {
      router.replace(`/logger/celebration?workoutId=${targetId}` as never);
    } else {
      router.dismissAll();
      router.replace('/(tabs)/workout' as never);
    }
    showToast({ message: t('workout.summary.savedToast') });
  };

  const handleRoutineConfirm = () => {
    if (!showRoutineSheet) return;
    try {
      routinesRepo.applyWorkoutToRoutine(db as unknown as import('@/db/types').AppDb, showRoutineSheet.routineId, showRoutineSheet.workoutId);
    } catch {}
    const recs = finishedRecords;
    const wid = showRoutineSheet.workoutId;
    setShowRoutineSheet(null);
    completeNavigation(recs, wid);
  };
  const handleRoutineCancel = () => {
    const recs = finishedRecords;
    const wid = finishedWorkoutId ?? showRoutineSheet?.workoutId;
    setShowRoutineSheet(null);
    completeNavigation(recs, wid ?? undefined);
  };

  const pickPhotos = async (fromCamera: boolean) => {
    const picker = await import('expo-image-picker');
    const res = fromCamera
      ? await picker.launchCameraAsync({ quality: 0.8, allowsEditing: false })
      : await picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: 3 - summaryDraft.photos.length });
    if (res.canceled) return;
    const assets = res.assets ?? [];
    for (const a of assets) {
      if (summaryDraft.photos.length >= 3) break;
      try {
        const { File, Directory, Paths } = await import('expo-file-system');
        const dir = new Directory(Paths.document, 'photos');
        if (!dir.exists) dir.create();
        const dest = new File(dir, `${newId()}.jpg`);
        new File(a.uri).copy(dest);
        setSummaryDraft({ photos: [...summaryDraft.photos, dest.uri] });
      } catch {
        setSummaryDraft({ photos: [...summaryDraft.photos, a.uri] });
      }
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.bg }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Button title={t('common.back')} variant="ghost" size="sm" onPress={() => router.back()} />
        <Text variant="headline">{t('workout.summary.title')}</Text>
        <Button title={t('common.save')} variant="primary" size="sm" onPress={onSave} />
      </View>
      <Field value={summaryDraft.title} onChangeText={(v) => setSummaryDraft({ title: v })} placeholder={t('workout.summary.titlePlaceholder')} />
      <Pressable onPress={() => setShowDate(true)} style={[styles.dateRow, { borderColor: c.line }]}>
        <Text variant="caption">
          {new Date(summaryDraft.startedAt).toLocaleDateString()} · {new Date(summaryDraft.startedAt).toLocaleTimeString()} → {new Date(summaryDraft.endedAt).toLocaleTimeString()}
        </Text>
      </Pressable>
      {showDate ? <DateTimePicker value={new Date(summaryDraft.startedAt)} mode="datetime" onChange={(_, d) => d && setSummaryDraft({ startedAt: d.getTime() })} /> : null}
      <Card style={styles.stats}>
        <View style={styles.statCol}>
          <Text variant="numLg" tabular>
            {formatChrono(durationS)}
          </Text>
          <Text variant="micro" tone="t3">
            {t('workout.summary.duration')}
          </Text>
        </View>
        <View style={styles.statCol}>
          <Text variant="numLg" tabular>
            {formatWeight(volumeKg, weightUnit, { tonnes: true })}
          </Text>
          <Text variant="micro" tone="t3">
            {t('workout.summary.volume')}
          </Text>
        </View>
        <View style={styles.statCol}>
          <Text variant="numLg" tabular>
            🏆 {records.length}
          </Text>
          <Text variant="micro" tone="t3">
            {t('workout.summary.records')}
          </Text>
        </View>
      </Card>
      {records.length > 0 ? (
        <Card style={styles.card}>
          {records.map((r, i) => (
            <Text key={i} variant="caption">
              🏆 {r.exerciseId} — {r.kind}
            </Text>
          ))}
        </Card>
      ) : null}
      <Field value={summaryDraft.description ?? ''} onChangeText={(v) => setSummaryDraft({ description: v })} placeholder={t('workout.summary.description')} multiline maxLength={500} />
      <Text variant="caption" tone="t3">
        {t('workout.summary.counter', { n: String(summaryDraft.description?.length ?? 0) })}
      </Text>
      <View style={styles.photos}>
        {summaryDraft.photos.map((uri, i) => (
          <Pressable key={uri} onPress={() => setSummaryDraft({ photos: summaryDraft.photos.filter((_, idx) => idx !== i) })} style={[styles.thumb, { backgroundColor: c.s2 }]}>
            <Text variant="caption">✕</Text>
          </Pressable>
        ))}
        {summaryDraft.photos.length < 3 ? <Button title="+ Photos" variant="ghost" size="sm" onPress={() => pickPhotos(false)} /> : null}
        <Button title={t('workout.summary.photoCamera')} variant="ghost" size="sm" onPress={() => pickPhotos(true)} />
      </View>
      <SegmentedControl
        options={[
          { key: 'public', label: t('visibility.public') },
          { key: 'followers', label: t('visibility.followers') },
          { key: 'private', label: t('visibility.private') },
        ]}
        value={summaryDraft.visibility}
        onChange={(k) => setSummaryDraft({ visibility: k as import('@/domain/enums').Visibility })}
      />
      <View style={styles.stravaRow}>
        <Text variant="bodySm" style={{ flex: 1 }}>
          {t('workout.summary.strava')}
        </Text>
        <Toggle value={summaryDraft.publishToStrava} onValueChange={(v) => setSummaryDraft({ publishToStrava: v })} />
      </View>
      <Button title={t('workout.summary.save')} variant="primary" size="lg" onPress={onSave} />
      {showRoutineSheet ? <UpdateRoutineSheet routineName={showRoutineSheet.name} diffs={showRoutineSheet.diffs} onConfirm={handleRoutineConfirm} onCancel={handleRoutineCancel} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: 12, padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateRow: { padding: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 8 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: 16 },
  statCol: { alignItems: 'center', gap: 4 },
  card: { gap: 4, padding: 12 },
  photos: { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  thumb: { width: 72, height: 72, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stravaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
