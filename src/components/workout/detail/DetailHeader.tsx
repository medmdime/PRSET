import { ids } from '@/testing/ids';
import type { TFunction } from 'i18next'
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

/**
 * The actions of the workout ⋯ menu (edit · save routine · share · delete).
 * Plain functions: the native header item on iOS (`HeaderActions`, kind
 * `menu`) and `DetailMenuButton` on Android read the same list.
 */
export function detailMenuActions(t: TFunction): MenuAction[] {
  return [
    { id: 'edit', title: t('workout.actions.edit'), image: 'pencil' },
    { id: 'saveRoutine', title: t('workoutDetail.saveAsRoutine'), image: 'plus' },
    { id: 'share', title: t('home.menu.share'), image: 'square.and.arrow.up' },
    { id: 'delete', title: t('common.delete'), image: 'trash', attributes: { destructive: true } },
  ]
}

/** Runs one action of `detailMenuActions`. */
export function runDetailMenuAction(id: string, { onEdit, onSaveRoutine, onShare, onDelete }: MenuProps) {
  if (id === 'edit') onEdit()
  else if (id === 'saveRoutine') onSaveRoutine()
  else if (id === 'share') onShare()
  else if (id === 'delete') onDelete()
}

/** ⋯ menu of the workout detail, as a kit trigger: the header button on Android (iOS uses the native bar item, see `detailMenuActions`). */
export function DetailMenuButton(props: MenuProps) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const actions = detailMenuActions(t)
  const onPressAction = ({ nativeEvent }: NativeActionEvent) => runDetailMenuAction(nativeEvent.event, props)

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
