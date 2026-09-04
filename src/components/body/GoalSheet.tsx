import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { displayValue, parseInput } from '@/components/body/format';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { formatNumber } from '@/domain/calc';
import type { MeasurementKind } from '@/domain/enums';
import { haptics } from '@/lib/haptics';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export interface GoalSheetHandle extends SheetHandle {
  open(kind: MeasurementKind): void;
}

/** B4 goal sheet (spec 07): dashed-line goal per kind, weight → weightGoalKg. */
export const GoalSheet = forwardRef<GoalSheetHandle>(function GoalSheet(_props, ref) {
  const { t } = useTranslation();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const lengthUnit = useSettings((s) => s.lengthUnit);
  const weightGoalKg = useSettings((s) => s.weightGoalKg);
  const measurementGoals = useSettings((s) => s.measurementGoals);
  const set = useSettings((s) => s.set);
  const sheetRef = useRef<SheetHandle>(null);

  const [kind, setKind] = useState<MeasurementKind>('weight');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const units = { weightUnit, lengthUnit };
  const currentGoal = kind === 'weight' ? weightGoalKg : (measurementGoals[kind] ?? null);

  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
    open: (k) => {
      setKind(k);
      setError(null);
      const s = useSettings.getState();
      const g = k === 'weight' ? s.weightGoalKg : (s.measurementGoals[k] ?? null);
      setText(g == null ? '' : formatNumber(displayValue(k, g, { weightUnit: s.weightUnit, lengthUnit: s.lengthUnit }).value, locale, 2));
      sheetRef.current?.present();
    },
  }));

  const unitLabel = kind === 'weight' ? t(`units.${weightUnit}`) : kind === 'bodyfat' ? t('units.percent') : t(`units.${lengthUnit}`);

  const onSave = () => {
    const canonical = parseInput(kind, text, units);
    if (canonical == null) {
      setError(t('errors.invalidNumber'));
      return;
    }
    setError(null);
    if (kind === 'weight') {
      set({ weightGoalKg: canonical });
    } else {
      set({ measurementGoals: { ...useSettings.getState().measurementGoals, [kind]: canonical } });
    }
    haptics.light();
    showToast({ message: t('body.goal.saved') });
    sheetRef.current?.dismiss();
  };

  const onRemove = () => {
    if (kind === 'weight') {
      set({ weightGoalKg: null });
    } else {
      const next = { ...useSettings.getState().measurementGoals };
      delete next[kind];
      set({ measurementGoals: next });
    }
    showToast({ message: t('body.goal.saved') });
    sheetRef.current?.dismiss();
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['40%']}>
      <View style={styles.content}>
        <View style={styles.toolbar}>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => sheetRef.current?.dismiss()} />
          <Text variant="hSm">{t('body.goal.title')}</Text>
          <Button title={t('common.ok')} variant="primary" size="sm" onPress={onSave} />
        </View>
        <Field
          label={t('body.entry.value')}
          value={text}
          onChangeText={(v) => {
            setText(v);
            if (error) setError(null);
          }}
          placeholder="76,0"
          error={error ?? undefined}
          keyboardType="decimal-pad"
          inSheet
          returnKeyType="done"
          onSubmitEditing={onSave}
          style={styles.valueField}
          right={
            <Text variant="caption" tone="t3">
              {unitLabel}
            </Text>
          }
        />
        <Text variant="caption" tone="t3">
          {t('body.goal.hint')}
        </Text>
        {currentGoal != null ? <Button title={t('body.goal.remove')} variant="destructive" size="md" onPress={onRemove} /> : null}
      </View>
    </Sheet>
  );
});

GoalSheet.displayName = 'GoalSheet';

const styles = StyleSheet.create({
  content: { gap: space.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  valueField: { minHeight: 56 },
});
