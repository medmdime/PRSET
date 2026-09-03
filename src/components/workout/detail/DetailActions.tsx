import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { space } from '@/theme/tokens';

interface Props {
  onRepeat: () => void;
}

/** Bottom actions of the workout detail (spec 02.4). */
export function DetailActions({ onRepeat }: Props) {
  const { t } = useTranslation()
  return (
    <View style={styles.row}>
      <Button title={t('workoutDetail.repeat')} variant="primary" size="md" onPress={onRepeat} />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { marginTop: space.xs },
})