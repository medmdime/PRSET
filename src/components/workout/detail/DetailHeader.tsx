import { ids } from '@/testing/ids';
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu'

import { IconMoreHorizontal } from '@/components/ui/icons'
import { Text } from '@/components/ui/Text'
import type { WorkoutTree } from '@/db/repo/workouts'
import type { AppLocale } from '@/lib/locale'
import { useTheme } from '@/theme/ThemeProvider'
import { radius } from '@/theme/tokens';

interface HeaderProps {
  workout: WorkoutTree;
  locale: AppLocale;
}

interface MenuProps {
  onEdit: () => void;
  onSaveRoutine: () => void;
  onShare: () => void;
  onDelete: () => void;
}

/** Date line of the workout detail (the title lives in the `Screen` app bar). */
export function DetailHeader({ workout, locale }: HeaderProps) {
  const { t } = useTranslation()
  const dateLocale = locale === 'en' ? enUS : fr
  const date = format(new Date(workout.startedAt), 'EEE d MMM yyyy', { locale: dateLocale })
  const start = format(new Date(workout.startedAt), 'HH:mm', { locale: dateLocale })
  const end = workout.endedAt ? format(new Date(workout.endedAt), 'HH:mm', { locale: dateLocale }) : '—'

  return (
    <Text variant="caption" tone="t3">
      {t('workoutDetail.dateRange', { date, start, end })}
    </Text>
  )
}

/** ⋯ menu of the workout detail (edit · save routine · share · delete). Rendered in the `Screen` app-bar row via `accessory`. */
export function DetailMenuButton({ onEdit, onSaveRoutine, onShare, onDelete }: MenuProps) {
  const { t } = useTranslation()
  const { c } = useTheme()

  const actions: MenuAction[] = [
    { id: 'edit', title: t('workout.actions.edit'), image: 'pencil' },
    { id: 'saveRoutine', title: t('workoutDetail.saveAsRoutine'), image: 'plus' },
    { id: 'share', title: t('home.menu.share'), image: 'square.and.arrow.up' },
    { id: 'delete', title: t('common.delete'), image: 'trash', attributes: { destructive: true } },
  ]

  const onPressAction = ({ nativeEvent }: NativeActionEvent) => {
    if (nativeEvent.event === 'edit') onEdit()
    else if (nativeEvent.event === 'saveRoutine') onSaveRoutine()
    else if (nativeEvent.event === 'share') onShare()
    else if (nativeEvent.event === 'delete') onDelete()
  }

  return (
    <MenuView actions={actions} onPressAction={onPressAction}>
      <View testID={ids.sheet.menu} style={[styles.trigger, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
        <IconMoreHorizontal size={20} color={c.t1} />
      </View>
    </MenuView>
  )
}

const styles = StyleSheet.create({
  trigger: { width: 44, height: 44, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
})
