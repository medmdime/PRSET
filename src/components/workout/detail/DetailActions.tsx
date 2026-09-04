import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Text } from '@/components/ui/Text'
import { useBottomInset } from '@/components/navigation/BannerSlot'
import { useActiveWorkout } from '@/store/active-workout'
import { useTheme } from '@/theme/ThemeProvider'
import { screenMargin, space } from '@/theme/tokens';

interface Props {
  onRepeat: () => void;
}

/** Bottom actions of the workout detail (spec 02.4): primary lg CTA, disabled while a workout is active. */
export function DetailActions({ onRepeat }: Props) {
  const { t } = useTranslation()
  const { c } = useTheme()
  // Docked footer rendered below the Screen scroll (see [id].tsx): side
  // margins 20, bottom = tab-bar inset (incl. banner) + 16 (G-066).
  const bottomInset = useBottomInset()
  const activeWorkout = useActiveWorkout((s) => s.workout)
  const disabled = activeWorkout != null
  return (
    <View style={[styles.dock, { backgroundColor: c.bg, paddingBottom: bottomInset + space.lg }]}>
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
  dock: { gap: space.sm, paddingTop: space.sm, paddingHorizontal: screenMargin },
})
