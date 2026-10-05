import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Text } from '@/components/ui/Text';
import { useActiveWorkout } from '@/store/active-workout';
import { space } from '@/theme/tokens';

export const StartTimeSheet = React.forwardRef<SheetHandle, object>((_props, ref) => {
  const { t } = useTranslation();
  const workout = useActiveWorkout((s) => s.workout);
  const setStartedAt = useActiveWorkout((s) => s.setStartedAt);
  const [date, setDate] = useState(new Date(workout?.startedAt ?? Date.now()));

  React.useEffect(() => {
    if (workout) setDate(new Date(workout.startedAt));
  }, [workout]);

  const onConfirm = () => {
    const ms = date.getTime();
    const now = Date.now();
    const clamped = Math.max(now - 24 * 3600 * 1000, Math.min(ms, now));
    void setStartedAt(clamped);
    (ref as React.RefObject<SheetHandle>).current?.dismiss();
  };

  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['50%']}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.adjustStart.title')}</Text>
        <DateTimeField value={date} mode="datetime" iosDisplay="spinner" maximumDate={new Date()} minimumDate={new Date(Date.now() - 24 * 3600 * 1000)} onChange={setDate} />
        <Button title={t('common.save')} variant="primary" size="md" onPress={onConfirm} />
        <Button title={t('common.cancel')} variant="ghost" size="md" onPress={() => (ref as React.RefObject<SheetHandle>).current?.dismiss()} />
      </View>
    </Sheet>
  );
});

StartTimeSheet.displayName = 'StartTimeSheet';

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg },
});
