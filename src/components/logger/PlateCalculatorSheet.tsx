import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { Stepper } from '@/components/ui/Stepper';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { BarbellDrawing } from '@/components/logger/BarbellDrawing';
import { PlateInventorySheet } from '@/components/settings/PlateInventorySheet';
import { barOptionKey, computePlates, groupPlates, resolveBarKg, smallestIncrementKg } from '@/domain/plates';
import { isValidBar } from '@/domain/settings-ranges';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { getCatalogExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { previousPerformance } from '@/db/repo/workouts';
import { placeholderFor } from '@/domain/placeholders';
import { haptics } from '@/lib/haptics';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { usePlateBridge } from '@/store/plate-bridge';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

export function PlateCalculatorSheet() {
  const { t } = useTranslation();
  const openSetId = usePlateBridge((s) => s.openSetId);
  const close = usePlateBridge((s) => s.close);
  const workout = useActiveWorkout((s) => s.workout);
  const focusedField = useLoggerUi((s) => s.focusedField);
  const updateSet = useActiveWorkout((s) => s.updateSet);
  const setDraft = useLoggerUi((s) => s.setDraft);
  // G-058: narrow selectors — settings writes (e.g. plate inventory edits)
  // re-render only through the slices this sheet reads.
  const weightUnit = useSettings((s) => s.weightUnit);
  const inventory = useSettings((s) => s.plateInventory);
  const barKgSetting = useSettings((s) => s.barKg);
  const previousAsPlaceholder = useSettings((s) => s.previousAsPlaceholder);
  const sheetRef = useRef<SheetHandle>(null);
  const inventoryRef = useRef<SheetHandle>(null);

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
      prefsBar = getExercisePrefs(db, exerciseId)?.barKg ?? null;
    } catch {}
    const catBar = (view as unknown as { bar?: number } | null)?.bar ?? null;
    return resolveBarKg(prefsBar, catBar, barKgSetting);
  }, [exerciseId, view, barKgSetting]);

  const [barChoice, setBarChoice] = useState<string>(barOptionKey(barKg));
  const [customBar, setCustomBar] = useState<string>(String(barKg));

  React.useEffect(() => {
    setBarChoice(barOptionKey(barKg));
    if (barOptionKey(barKg) === 'custom') setCustomBar(String(barKg));
  }, [barKg]);

  const handleBarChange = (key: string) => {
    setBarChoice(key);
    if (key === 'custom') {
      setCustomBar(String(barKg));
      return;
    }
    const n = parseFloat(key);
    if (!Number.isNaN(n)) {
      try {
        setExercisePrefs(db, exerciseId, { barKg: n });
      } catch {}
    }
  };

  const handleCustomBar = (txt: string) => {
    setCustomBar(txt);
    const n = Number(txt.replace(',', '.'));
    if (isValidBar(n)) {
      try {
        setExercisePrefs(db, exerciseId, { barKg: n });
      } catch {}
    }
  };

  const customBarKg = Number(customBar.replace(',', '.'));
  const effectiveBarKg = barChoice === 'custom' ? (isValidBar(customBarKg) ? customBarKg : barKg) : parseFloat(barChoice) || barKg;

  const initialTarget = useMemo(() => {
    if (!focused) return 100;
    const v = focused.set.weightKg;
    if (v != null) return v;
    const ph = (() => {
      try {
        const tarList = useActiveWorkout.getState().targets[focused.we.id] ?? [];
        const idx = focused.we.sets.findIndex((s) => s.id === focused.set.id);
        const tar = tarList[idx] ?? null;
        let prev: unknown = null;
        try {
          const list = previousPerformance(db, exerciseId, { excludeWorkoutId: workout?.id });
          prev = (list as unknown as unknown[])[idx] ?? null;
        } catch {}
        const phVal = placeholderFor('weight', tar as never, prev as never, previousAsPlaceholder);
        if (phVal != null) return phVal as number;
      } catch {}
      return 60;
    })();
    return ph as number;
  }, [focused, exerciseId, workout?.id, previousAsPlaceholder]);

  const [targetKg, setTargetKg] = useState(initialTarget);

  React.useEffect(() => {
    setTargetKg(initialTarget);
  }, [initialTarget]);

  React.useEffect(() => {
    if (openSetId) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [openSetId]);

  const step = smallestIncrementKg(inventory) || 2.5;
  const result = useMemo(() => computePlates(targetKg, effectiveBarKg, inventory), [targetKg, effectiveBarKg, inventory]);
  const groups = useMemo(() => groupPlates(result.perSide), [result.perSide]);
  const perSideText = groups.length ? groups.map((g) => t('plates.perSideList', { count: g.count, kg: g.kg })).join(' · ') : '—';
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
    { key: 'custom', label: t('plates.barOptions.custom') },
  ];

  if (!focused) return null;

  return (
    <>
      <Sheet ref={sheetRef} snapPoints={['70%']} onDismiss={close}>
        <View style={styles.content}>
          <Text variant="headline">{t('plates.title')}</Text>
          <View style={styles.barRow}>
            <Text variant="caption" tone="t3">
              {t('plates.bar', { kg: effectiveBarKg })}
            </Text>
            <SegmentedControl options={barOptions} value={barChoice} onChange={handleBarChange} />
            {barChoice === 'custom' ? (
              <Field
                value={customBar}
                onChangeText={handleCustomBar}
                keyboardType="decimal-pad"
                inSheet
                error={customBar !== '' && !isValidBar(customBarKg) ? t('errors.invalidNumber') : undefined}
              />
            ) : null}
          </View>
          <View style={styles.targetRow}>
            <Text variant="caption">{t('plates.target')}</Text>
            <Stepper
              value={targetKg}
              onChange={setTargetKg}
              step={step}
              min={effectiveBarKg}
              max={300}
              format={(n) => `${formatNumber(kgToUnit(n, weightUnit), 'fr', 2)} ${weightUnit}`}
            />
            <Text variant="caption" tone="t3">
              {displayTarget} {weightUnit} total
            </Text>
          </View>
          <BarbellDrawing perSide={result.perSide} barKg={effectiveBarKg} />
          <Text variant="caption">
            {t('plates.perSide')} {perSideText}
          </Text>
          {result.unreachable ? (
            <Text variant="caption" tone="warm">
              {t('plates.remainder', { kg: formatNumber(result.remainderKg, 'fr', 2) })} —{' '}
              {t('plates.unreachable', { kg: formatNumber(kgToUnit(closest, weightUnit), 'fr', 2) })}
            </Text>
          ) : null}
          <Text variant="caption" tone="t3">
            {t('plates.kgOnly')}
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
  content: { gap: space.md, padding: space.lg },
  barRow: { gap: space.sm },
  targetRow: { gap: space.sm, alignItems: 'center' },
});
