// Share-image data: workout tree → ShareData (spec 03 §3.11, ticket T-023).
// Every formula through domain/calc; every read through db/repo.

import type { MeasureType, SetType } from '@/domain/enums';
import { formatChrono, formatWeight, setVolumeKg, workoutDurationS, type WeightUnit } from '@/domain/calc';
import { formatRecordValue } from '@/domain/records';
import type { AppDb } from '@/db/types';
import { getWorkout } from '@/db/repo/workouts';
import { listRecords } from '@/db/repo/records';

import type { ShareData } from './template';

export interface ShareContext {
  unit: WeightUnit;
  nameOf: (exerciseId: string) => string;
  measureOf: (exerciseId: string) => MeasureType;
  kindLabelOf: (kind: string) => string;
  setsLine: (count: number) => string;
}

export interface ShareSource {
  data: ShareData;
  photoUri: string | null;
}

/**
 * Build the share payload for a workout: title, chrono, volume (tonnes
 * format), records first, every exercised muscle group as detail lines.
 */
export function buildShareSource(db: AppDb, workoutId: string, ctx: ShareContext): ShareSource | null {
  const tree = getWorkout(db, workoutId);
  if (!tree) return null;

  const durationS = workoutDurationS(tree.startedAt, tree.endedAt ?? tree.startedAt);
  const perExercise = tree.exercises.map((we, position) => {
    const mt = ctx.measureOf(we.exerciseId);
    let volumeKg = 0;
    let workingSets = 0;
    for (const s of we.sets) {
      const like = {
        setType: s.setType as SetType,
        completed: !!s.completed,
        weightKg: s.weightKg,
        reps: s.reps,
        durationS: s.durationS,
        distanceM: s.distanceM,
      };
      volumeKg += setVolumeKg(like, mt);
      if (like.completed && like.setType !== 'W') workingSets += 1;
    }
    return { exerciseId: we.exerciseId, position, volumeKg, workingSets };
  });

  const totalVolumeKg = perExercise.reduce((acc, e) => acc + e.volumeKg, 0);
  const records = listRecords(db, { workoutId }).map((r) => ({
    exerciseName: ctx.nameOf(r.exerciseId),
    label: `${ctx.kindLabelOf(r.kind)} ${formatRecordValue(r.kind, r.value, ctx.unit)}`,
  }));

  const exercises = perExercise
    .filter((e) => e.workingSets > 0)
    .sort((a, b) => b.volumeKg - a.volumeKg || a.position - b.position)
    .map((e) => ({
      name: ctx.nameOf(e.exerciseId),
      detail: `${ctx.setsLine(e.workingSets)} · ${formatWeight(e.volumeKg, ctx.unit, { tonnes: true })}`,
    }));

  return {
    data: {
      title: tree.title,
      durationLabel: formatChrono(durationS),
      volumeLabel: formatWeight(totalVolumeKg, ctx.unit, { tonnes: true }),
      records,
      exercises,
      hasPhoto: tree.photos.length > 0,
    },
    photoUri: tree.photos[0]?.uri ?? null,
  };
}
