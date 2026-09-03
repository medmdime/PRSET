import React, { useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'

import { IconButton } from '@/components/ui/IconButton'
import { Button } from '@/components/ui/Button'
import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import type { WorkoutTree } from '@/db/repo/workouts'
import type { AppLocale } from '@/lib/locale'
import { space } from '@/theme/tokens';

interface Props {
  workout: WorkoutTree;
  locale: AppLocale;
  onEdit: () => void;
  onSaveRoutine: () => void;
  onShare: () => void;
  onDelete: () => void;
}

/** Header of the workout detail: date range + ⋯ menu (edit · save routine · share · delete). */
export function DetailHeader({ workout, locale, onEdit, onSaveRoutine, onShare, onDelete }: Props) {
  const { t } = useTranslation()
  const menuRef = useRef<SheetHandle>(null)
  const dateLocale = locale === 'en' ? enUS : fr
  const date = format(new Date(workout.startedAt), 'EEE d MMM yyyy', { locale: dateLocale })
  const start = format(new Date(workout.startedAt), 'HH:mm', { locale: dateLocale })
  const end = workout.endedAt ? format(new Date(workout.endedAt), 'HH:mm', { locale: dateLocale }) : '—'

  return (
    <View style={styles.row}>
      <Text variant="caption" tone="t3">
        {t('workoutDetail.dateRange', { date, start, end })}
      </Text>
      <IconButton icon="more-horizontal" label={t('common.moreActions')} size={36} onPress={() => menuRef.current?.present()} />
      <Sheet ref={menuRef} snapPoints={['30%']}>
        <View style={styles.menu}>
          <Button title={t('workout.actions.edit')} variant="ghost" onPress={() => { menuRef.current?.dismiss(); onEdit() }} />
          <Button title={t('workoutDetail.saveAsRoutine')} variant="ghost" onPress={() => { menuRef.current?.dismiss(); onSaveRoutine() }} />
          <Button title={t('home.menu.share')} variant="ghost" onPress={() => { menuRef.current?.dismiss(); onShare() }} />
          <Button title={t('common.delete')} variant="ghost" onPress={() => { menuRef.current?.dismiss(); onDelete() }} />
        </View>
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menu: { gap: space.sm },
})