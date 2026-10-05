import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Text } from '@/components/ui/Text';
import { confirmUnvalidated } from '@/components/logger/UnvalidatedSetsDialog';
import { runFinishFlow } from '@/lib/finish-flow';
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
  // "Finish now" continues once this sheet has left the screen: the summary
  // is a native modal, and a modal presented while a sheet is still going
  // away is refused by the system.
  const finishAfterDismiss = useRef(false);
  const onDismissed = () => {
    if (!finishAfterDismiss.current) return;
    finishAfterDismiss.current = false;
    // The same flow as « Terminer »: unvalidated sets are asked about, and
    // the summary opens once, with the end time chosen here.
    runFinishFlow({
      ask: confirmUnvalidated,
      openSummary: () => {
        useActiveWorkout.getState().setSummaryDraft({ endedAt });
        router.push('/logger/summary');
      },
    }).catch(() => {});
  };
  return (
    <Sheet ref={ref as React.Ref<SheetHandle>} snapPoints={['50%']} scrim={false} onDismiss={onDismissed}>
      <View style={styles.content}>
        <Text variant="headline">{t('workout.longWorkout.title')}</Text>
        <Text variant="bodySm" tone="t2">
          {t('workout.longWorkout.body', { hours })}
        </Text>
        <DateTimeField value={new Date(endedAt)} mode="datetime" maximumDate={new Date()} minimumDate={new Date(props.startedAt + 60000)} onChange={(d) => setEndedAt(d.getTime())} />
        <Button
          title={t('workout.longWorkout.finish')}
          variant="primary"
          size="md"
          onPress={() => {
            finishAfterDismiss.current = true;
            (ref as React.RefObject<SheetHandle>).current?.dismiss();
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
