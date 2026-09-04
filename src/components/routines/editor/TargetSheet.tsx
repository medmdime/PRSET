// Target sheet of the routine editor (spec 04.2): segmented fixed/range/
// duration/distance (kinds allowed depend on `measureType`), steppers,
// optional target weight, RPE chips, set-type segment. Writes through
// `updateSet`; delete removes the row (toast + undo in the caller).

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { getCatalogExercise } from '@/catalog/index';
import type { MeasureType, SetType } from '@/domain/enums';
import { formatChrono, formatNumber, kgToUnit, unitToKg as toKg } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useRoutineEditor } from '@/store/routine-editor';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

export interface TargetSheetHandle {
  present: (localId: string, setId: string) => void;
  dismiss: () => void;
}

type Kind = 'reps' | 'range' | 'duration' | 'distance';

function kindsFor(mt: MeasureType): Kind[] {
  if (mt === 'duration') return ['duration'];
  if (mt === 'cardio') return ['duration', 'distance'];
  return ['reps', 'range'];
}

export const TargetSheet = forwardRef<TargetSheetHandle>(function TargetSheet(_, ref) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sheetRef = useRef<SheetHandle>(null);
  const weightUnit = useSettings((s) => s.weightUnit);
  const weightIncrement = useSettings((s) => s.weightIncrement);
  const [localId, setLocalId] = useState<string | null>(null);
  const [setId, setSetId] = useState<string | null>(null);
  const [rowN, setRowN] = useState(1);
  const [measure, setMeasure] = useState<MeasureType>('weight_reps');
  const [kind, setKind] = useState<Kind>('range');
  const [reps, setReps] = useState(8);
  const [from, setFrom] = useState(8);
  const [to, setTo] = useState(12);
  const [weight, setWeight] = useState(0);
  const [duration, setDuration] = useState(60);
  const [distanceKm, setDistanceKm] = useState(1);
  const [rpe, setRpe] = useState<number | null>(null);
  const [setType, setSetType] = useState<SetType>('N');

  useImperativeHandle(ref, () => ({
    present: (lid, sid) => {
      const draft = useRoutineEditor.getState().draft;
      const ex = draft?.exercises.find((e) => e.localId === lid);
      const s = ex?.sets.find((x) => x.id === sid);
      if (!ex || !s) return;
      const mt = (getCatalogExercise(ex.exerciseId)?.t ?? 'weight_reps') as MeasureType;
      setLocalId(lid);
      setSetId(sid);
      setRowN(ex.sets.findIndex((x) => x.id === sid) + 1);
      setMeasure(mt);
      if (mt === 'duration') {
        setKind('duration');
        setDuration(s.targetDurationS ?? 60);
      } else if (mt === 'cardio') {
        setKind(s.targetDistanceM != null && s.targetDurationS == null ? 'distance' : 'duration');
        setDuration(s.targetDurationS ?? 300);
        setDistanceKm((s.targetDistanceM ?? 1000) / 1000);
      } else if (s.targetRepsMin != null && s.targetRepsMax != null && s.targetRepsMin !== s.targetRepsMax) {
        setKind('range');
        setFrom(s.targetRepsMin);
        setTo(s.targetRepsMax);
      } else {
        setKind('reps');
        setReps(s.targetRepsMin ?? s.targetRepsMax ?? 8);
      }
      setWeight(kgToUnit(s.targetWeightKg ?? 0, weightUnit));
      setRpe(s.targetRpe);
      setSetType(s.setType);
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  const kinds = kindsFor(measure);
  const activeKind: Kind = kinds.includes(kind) ? kind : 'reps';

  const onValidate = () => {
    if (!localId || !setId) return;
    const patch =
      measure === 'duration'
        ? { targetRepsMin: null, targetRepsMax: null, targetWeightKg: null, targetDurationS: duration, targetDistanceM: null, targetRpe: rpe, setType }
        : measure === 'cardio'
          ? {
              targetRepsMin: null,
              targetRepsMax: null,
              targetWeightKg: null,
              targetDurationS: activeKind === 'distance' ? null : duration,
              targetDistanceM: activeKind === 'distance' ? Math.round(distanceKm * 1000) : null,
              targetRpe: rpe,
              setType,
            }
          : {
              targetRepsMin: activeKind === 'range' ? Math.min(from, to) : reps,
              targetRepsMax: activeKind === 'range' ? Math.max(from, to) : reps,
              targetWeightKg: weight > 0 ? toKg(weight, weightUnit) : null,
              targetDurationS: null,
              targetDistanceM: null,
              targetRpe: rpe,
              setType,
            };
    useRoutineEditor.getState().updateSet(localId, setId, patch);
    sheetRef.current?.dismiss();
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['70%']} title={t('routines.targets.title', { n: rowN })}>
      <View style={styles.content}>
        <SegmentedControl options={kinds.map((k) => ({ key: k, label: t(`routines.targets.kind.${k}`) }))} value={activeKind} onChange={(k) => setKind(k as Kind)} />
        {activeKind === 'reps' ? (
          <Stepper value={reps} onChange={setReps} step={1} min={1} max={200} format={(n) => `${n} ${t('routines.targets.reps')}`} />
        ) : null}
        {activeKind === 'range' ? (
          <View style={styles.range}>
            <Text variant="caption">{t('routines.targets.from')}</Text>
            <Stepper value={from} onChange={setFrom} step={1} min={1} max={200} format={(n) => String(n)} />
            <Text variant="caption">{t('routines.targets.to')}</Text>
            <Stepper value={to} onChange={setTo} step={1} min={1} max={200} format={(n) => String(n)} />
          </View>
        ) : null}
        {activeKind === 'duration' ? <Stepper value={duration} onChange={setDuration} step={15} min={15} max={7200} format={(n) => formatChrono(n)} /> : null}
        {activeKind === 'distance' ? (
          <Stepper value={distanceKm} onChange={setDistanceKm} step={0.5} min={0.5} max={100} format={(n) => `${formatNumber(n, locale, 2)} km`} />
        ) : null}
        {measure !== 'duration' && measure !== 'cardio' ? (
          <View style={styles.field}>
            <Text variant="caption">{t('routines.targets.weight')}</Text>
            <Stepper value={weight} onChange={setWeight} step={weightIncrement} min={0} max={500} format={(n) => `${formatNumber(n, locale, 2)} ${weightUnit}`} />
          </View>
        ) : null}
        <Text variant="caption">{t('routines.targets.rpe')}</Text>
        <View style={styles.rpe}>
          {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
            <Chip key={v} label={String(v).replace('.', ',')} selected={rpe === v} size="sm" onPress={() => setRpe(rpe === v ? null : v)} />
          ))}
        </View>
        <Text variant="caption">{t('workout.setTypeSheetTitle')}</Text>
        <SegmentedControl
          options={(['W', 'N', 'F', 'D'] as SetType[]).map((k) => ({ key: k, label: t(`setTypes.short.${k}`) }))}
          value={setType}
          onChange={(k) => setSetType(k as SetType)}
        />
        <Button title={t('common.validate')} variant="primary" size="lg" onPress={onValidate} />
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  content: { gap: space.md, paddingVertical: space.sm },
  field: { gap: space.xs },
  range: { gap: space.sm },
  rpe: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
});
