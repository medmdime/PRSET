import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Stepper } from '@/components/ui/Stepper';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { BarbellDrawing } from '@/components/logger/BarbellDrawing';
import { PlateInventorySheet } from '@/components/settings/PlateInventorySheet';
import { computePlates, groupPlates, resolveBarKg, smallestIncrementKg } from '@/domain/plates';
import { formatNumber, kgToUnit, unitToKg } from '@/domain/calc';
import { getCatalogExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { usePlateBridge } from '@/store/plate-bridge';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';

export function PlateCalculatorSheet() {
  const { t } = useTranslation();
  const { c } = useTheme();
  const openSetId = usePlateBridge((s) => s.openSetId);
  const close = usePlateBridge((s) => s.close);
  const workout = useActiveWorkout((s) => s.workout);
  const draft = useLoggerUi((s) => s.draft);
  const focusedField = useLoggerUi((s) => s.focusedField);
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const setDraft = useLoggerUi((s) => s.setDraft);
  const settings = useSettings();
  const weightUnit = settings.weightUnit;
  const inventory = settings.plateInventory;
  const sheetRef = useRef<SheetHandle>(null);
  const inventoryRef = useRef<SheetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));

  const focused = useMemo(() => {
    if (!openSetId || !workout) return null;
    for (const we of workout.exercises) {
      const s = we.sets.find((x) => x.id === openSetId);
      if (s) return { we, set: s };
    }
    return null;
  }, [openSetId, workout]);

  const exerciseId = focused?.we.exerciseId ?? '';
  const view = useMemo(() => {
    try {
      return getCatalogExercise(exerciseId);
    } catch {
      return null;
    }
  }, [exerciseId]);

  const barKg = useMemo(() => {
    let prefsBar: number | null = null;
    try {
      prefsBar = getExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId)?.barKg ?? null;
    } catch {}
    const catBar = (view as unknown as { bar?: number } | null)?.bar ?? null;
    return resolveBarKg(prefsBar, catBar, settings.barKg);
  }, [exerciseId, view, settings.barKg]);

  const [barChoice, setBarChoice] = useState<string>(String(barKg));

  React.useEffect(() => {
    setBarChoice(String(barKg));
  }, [barKg]);

  const handleBarChange = (key: string) => {
    setBarChoice(key);
    if (key === 'other') return;
    const n = parseFloat(key);
    if (!Number.isNaN(n)) {
      try {
        setExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId, { barKg: n });
      } catch {}
    }
  };

  const initialTarget = useMemo(() => {
    if (!focused) return 100;
    const v = focused.set.weightKg;
    if (v != null) return v;
    const ph = (() => {
      try {
        const { placeholderFor } = require('@/domain/placeholders') as typeof import('@/domain/placeholders');
        const { previousPerformance } = require('@/db/repo/workouts') as typeof import('@/db/repo/workouts');
        const tarList = useActiveWorkout.getState().targets[focused.we.id] ?? [];
        const idx = focused.we.sets.findIndex((s) => s.id === focused.set.id);
        const tar = tarList[idx] ?? null;
        let prev: unknown = null;
        try {
          const list = previousPerformance(db as unknown as import('@/db/types').AppDb, exerciseId, { excludeWorkoutId: workout?.id });
          prev = (list as unknown as unknown[])[idx] ?? null;
        } catch {}
        const phVal = placeholderFor('weight', tar as never, prev as never);
        if (phVal != null) return phVal as number;
      } catch {}
      return 60;
    })();
    return ph as number;
  }, [focused, exerciseId, workout?.id]);

  const [targetKg, setTargetKg] = useState(initialTarget);

  React.useEffect(() => {
    setTargetKg(initialTarget);
  }, [initialTarget]);

  React.useEffect(() => {
    if (openSetId) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [openSetId]);

  const step = smallestIncrementKg(inventory) || 2.5;
  const result = useMemo(() => computePlates(targetKg, parseFloat(barChoice) || barKg, inventory), [targetKg, barChoice, barKg, inventory]);
  const groups = useMemo(() => groupPlates(result.perSide), [result.perSide]);
  const perSideText = groups.length ? groups.map((g) => `${g.count} × ${g.kg}`).join(' · ') : '—';
  const displayTarget = formatNumber(kgToUnit(targetKg, weightUnit), 'fr', 2);
  const closest = result.loadedKg;

  const onApply = () => {
    if (!focused) return;
    const kg = result.loadedKg;
    void updateSet(focused.set.id, { weightKg: kg } as unknown as Partial<import('@/db/schema').WorkoutSet>);
    if (focusedField?.setId === focused.set.id && focusedField?.field === 'weight') {
      const formatted = formatNumber(kgToUnit(kg, weightUnit), 'fr', 2).replace('.', ',');
      setDraft(formatted);
    }
    haptics.light();
    close();
  };

  const barOptions = [
    { key: '20', label: '20' },
    { key: '15', label: '15' },
    { key: '10', label: '10' },
    { key: String(settings.barKg), label: `${settings.barKg}` },
  ].filter((v, i, a) => a.findIndex((x) => x.key === v.key) === i);

  if (!focused) return null;

  return (
    <>
      <Sheet ref={sheetRef} snapPoints={['70%']} onDismiss={close}>
        <View style={styles.content}>
          <Text variant="headline">{t('plates.title')}</Text>
          <View style={styles.barRow}>
            <Text variant="caption" tone="t3">
              {t('plates.bar', { kg: barChoice })}
            </Text>
            <SegmentedControl options={barOptions} value={barChoice} onChange={handleBarChange} />
          </View>
          <View style={styles.targetRow}>
            <Text variant="caption">{t('plates.target')}</Text>
            <Stepper
              value={targetKg}
              onChange={setTargetKg}
              step={step}
              min={parseFloat(barChoice) || barKg}
              max={300}
              format={(n) => `${formatNumber(kgToUnit(n, weightUnit), 'fr', 2)} ${weightUnit}`}
            />
            <Text variant="caption" tone="t3">
              {displayTarget} {weightUnit} total
            </Text>
          </View>
          <BarbellDrawing perSide={result.perSide} barKg={parseFloat(barChoice) || barKg} />
          <Text variant="caption">
            {t('plates.perSide')} {perSideText}
          </Text>
          {result.unreachable ? (
            <Text variant="caption" tone="warm">
              {t('plates.remainder', { kg: formatNumber(result.remainderKg, 'fr', 2) })} — {formatNumber(kgToUnit(closest, weightUnit), 'fr', 2)} {weightUnit} possible
            </Text>
          ) : null}
          <Text variant="caption" tone="t3">
            {t('plates.kgOnly', { defaultValue: 'Inventaire en kg' })}
          </Text>
          <Button title={t('plates.inventory')} variant="ghost" size="sm" onPress={() => inventoryRef.current?.present()} />
          <Button title={t('plates.apply')} variant="primary" size="lg" onPress={onApply} />
        </View>
      </Sheet>
      <PlateInventorySheet ref={inventoryRef} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16 },
  barRow: { gap: 8 },
  targetRow: { gap: 8, alignItems: 'center' },
});
