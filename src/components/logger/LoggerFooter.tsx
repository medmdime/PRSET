import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { useActiveWorkout } from '@/store/active-workout';
import {loggerMargin, space} from '@/theme/tokens';

export function LoggerFooter({ onAddExercise }: { onAddExercise?: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.footer}>
      {onAddExercise ? <Button title={t('workout.addExercise')} variant="secondary" onPress={onAddExercise} /> : null}
      <Button
        title={t('workout.cancelWorkout')}
        variant="destructive"
        onPress={async () => {
          const { confirm } = await import('@/store/dialog');
          const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('workout.abandonDialog.confirm'), cancelLabel: t('workout.abandonDialog.cancel'), destructive: true });
          if (ok) {
            await useActiveWorkout.getState().abandon();
            router.back();
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { gap: space.sm, padding: loggerMargin },
});