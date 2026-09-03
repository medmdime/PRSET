import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { useRouter } from 'expo-router';
import { space } from '@/theme/tokens';

export const StaleWorkoutSheet = React.forwardRef<SheetHandle, { startedAt: number }>((props, ref) => {
  const { t } = useTranslation();
  const router = useRouter();
  const dismissStale = useLoggerUi((s) => s.dismissStale);
  const [endedAt, setEndedAt] = useState(() => props.startedAt + 90 * 60 * 1000);
  const hours = Math.floor((Date.now() - props.startedAt) / 3600000);
  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['50%']} scrim={false}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.longWorkout.title')}</Text>
        <Text variant="bodySm" tone="t2">
          {t('workout.longWorkout.body', { hours })}
        </Text>
        <DateTimePicker value={new Date(endedAt)} mode="datetime" maximumDate={new Date()} minimumDate={new Date(props.startedAt + 60000)} onChange={(_, d) => d && setEndedAt(d.getTime())} />
        <Button
          title={t('workout.longWorkout.finish')}
          variant="primary"
          size="md"
          onPress={() => {
            useActiveWorkout.getState().prepareSummary();
            useActiveWorkout.getState().setSummaryDraft({ endedAt });
            (ref as React.RefObject<SheetHandle>).current?.dismiss();
            router.push('/logger/summary' as never);
          }}
        />
        <Button
          title={t('workout.longWorkout.stillTraining')}
          variant="ghost"
          size="md"
          onPress={() => {
            dismissStale();
            (ref as React.RefObject<SheetHandle>).current?.dismiss();
          }}
        />
      </View>
    </Sheet>
  );
});

StaleWorkoutSheet.displayName = 'StaleWorkoutSheet';

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg },
});
