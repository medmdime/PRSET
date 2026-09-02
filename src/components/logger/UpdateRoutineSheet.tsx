import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { useSettings } from '@/store/settings';

export interface DiffRow {
  exerciseId: string;
  name: string;
  from: string;
  to: string;
}

export function UpdateRoutineSheet({
  routineName,
  diffs,
  onConfirm,
  onCancel,
}: {
  routineName: string;
  diffs: DiffRow[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const ref = useRef<SheetHandle>(null);
  React.useEffect(() => {
    ref.current?.present();
  }, []);
  return (
    <Sheet ref={ref} snapPoints={['50%']} onDismiss={onCancel}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.updateRoutine.title', { routine: routineName })}</Text>
        <Text variant="bodySm" tone="t2">
          {t('workout.updateRoutine.body')}
        </Text>
        {diffs.map((d) => (
          <View key={d.exerciseId} style={styles.row}>
            <Text variant="bodySm">{d.name}</Text>
            <Text variant="caption" tone="t3">
              {d.from} → {d.to}
            </Text>
          </View>
        ))}
        <Button title={t('workout.updateRoutine.confirm')} variant="primary" size="md" onPress={onConfirm} />
        <Button title={t('workout.updateRoutine.keep')} variant="ghost" size="md" onPress={onCancel} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
