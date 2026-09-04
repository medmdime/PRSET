import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useActiveWorkout } from '@/store/active-workout'
import { space } from '@/theme/tokens';

interface Props {
  onRepeat: () => void;
}

/** Bottom actions of the workout detail (spec 02.4): primary lg CTA, disabled while a workout is active. */
export function DetailActions({ onRepeat }: Props) {
  const { t } = useTranslation()
  const activeWorkout = useActiveWorkout((s) => s.workout)
  const disabled = activeWorkout != null
  return (
    <View style={styles.dock}>
      <Button title={t('workoutDetail.repeat')} variant="primary" size="lg" disabled={disabled} onPress={onRepeat} />
      {disabled ? (
        <Text variant="caption" tone="t3" align="center">
          {t('workout.inProgressHint')}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  dock: { gap: space.sm, paddingTop: space.sm },
})
