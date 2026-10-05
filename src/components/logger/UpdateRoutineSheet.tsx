import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

export interface DiffRow {
  exerciseId: string;
  name: string;
  from: string;
  to: string;
}

const SNAP_POINTS = ['50%'];

/**
 * « Mettre à jour {{routine}} ? » (spec 03 §3.10c), after a save.
 *
 * Render it for the whole life of the screen and drive it with `open`: a
 * native sheet asked to open in the commit that mounts it does not open, so
 * it must already be there when the diff arrives.
 *
 * The answer is passed on once the sheet has left the screen (`onDismiss`):
 * what follows is a navigation, and a screen presented while a sheet is still
 * going away is refused by the system. Swiping the sheet away keeps the targets.
 */
export function UpdateRoutineSheet({
  open,
  routineName,
  diffs,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  routineName: string;
  diffs: DiffRow[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const ref = useRef<SheetHandle>(null);
  const answer = useRef<'confirm' | 'keep'>('keep');
  React.useEffect(() => {
    if (!open) return;
    answer.current = 'keep';
    ref.current?.present();
  }, [open]);
  const close = (choice: 'confirm' | 'keep') => {
    answer.current = choice;
    ref.current?.dismiss();
  };
  const onDismissed = () => {
    if (answer.current === 'confirm') onConfirm();
    else onCancel();
  };
  return (
    <Sheet ref={ref} snapPoints={SNAP_POINTS} onDismiss={onDismissed}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.updateRoutine.title', { routine: routineName })}</Text>
        <Text variant="bodySm" tone="t2">
          {t('workout.updateRoutine.body')}
        </Text>
        {diffs.map((d) => (
          <Text key={d.exerciseId} variant="bodySm">
            {t('workout.updateRoutine.row', { exercise: d.name, from: d.from, to: d.to })}
          </Text>
        ))}
        <Button title={t('workout.updateRoutine.confirm')} variant="primary" size="md" haptic="light" onPress={() => close('confirm')} />
        <Button title={t('workout.updateRoutine.keep')} variant="ghost" size="md" onPress={() => close('keep')} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg },
});
