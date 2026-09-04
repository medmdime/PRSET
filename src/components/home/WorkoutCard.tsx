import React, { useMemo } from 'react'
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu'

import { Card } from '@/components/ui/Card'
import { PressableScale } from '@/components/ui/PressableScale'
import { IconMoreHorizontal } from '@/components/ui/icons'
import { Text } from '@/components/ui/Text'
import { formatDurationHuman, formatWeight } from '@/domain/calc'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { useLocale } from '@/lib/locale'
import { dateCaption } from '@/lib/date-caption'
import type { Workout } from '@/db/schema'
import type { WorkoutCardPreview } from '@/db/repo/workouts'
import { useSettings } from '@/store/settings'
import { useTheme } from '@/theme/ThemeProvider'
import { radius, space } from '@/theme/tokens'

interface WorkoutCardProps {
  workout: Workout
  preview?: WorkoutCardPreview
  onMenu?: () => void
  onShare?: () => void
  onEdit?: () => void
  onDelete?: () => void
  compact?: boolean
  /** H-018: chrome over the glow for the first rows only (≤ ~6 BlurViews per screen). */
  chrome?: boolean
}

export const WorkoutCard = React.memo(function WorkoutCard({ workout, preview, onMenu, onShare, onEdit, onDelete, compact, chrome }: WorkoutCardProps) {
  const { t } = useTranslation()
  const locale = useLocale()
  const router = useRouter()
  const { c } = useTheme()
  const weightUnit = useSettings((s) => s.weightUnit)
  const { index } = useExerciseIndex()
  const photo = preview?.photoUri ?? null

  const names = useMemo(() => {
    const out = new Map<string, string>()
    for (const v of index) out.set(v.id, v.name)
    return out
  }, [index])

  const durationS = Math.max(0, Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000))
  const durationHuman = formatDurationHuman(durationS, locale)
  const volumeHuman = formatWeight(workout.volumeKg, weightUnit, { tonnes: true, locale })
  const a11yLabel = t('home.cardA11y', { title: workout.title, date: dateCaption(workout.startedAt, locale, t), volume: volumeHuman, records: workout.prCount })

  const onShareAction = onShare ?? onMenu ?? (() => {})
  const onEditAction = onEdit ?? onMenu ?? (() => {})
  const onDeleteAction = onDelete ?? onMenu ?? (() => {})
  const actions = [
    { name: 'share', label: t('common.share') },
    { name: 'edit', label: t('common.edit') },
    { name: 'delete', label: t('common.delete') },
  ]
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'share') onShareAction()
    else if (event.nativeEvent.actionName === 'edit') onEditAction()
    else if (event.nativeEvent.actionName === 'delete') onDeleteAction()
  }
  // H-012: the ⋯ opens the native context menu (same i18n labels as the
  // accessibility actions above). The trigger is a plain View styled like
  // the ghost IconButton: MenuView owns the tap, so no Pressable inside.
  const menuActions: MenuAction[] = [
    { id: 'share', title: t('common.share'), image: 'square.and.arrow.up' },
    { id: 'edit', title: t('common.edit'), image: 'pencil' },
    { id: 'delete', title: t('common.delete'), image: 'trash', attributes: { destructive: true } },
  ]
  const onPressAction = (event: NativeActionEvent) => {
    if (event.nativeEvent.event === 'share') onShareAction()
    else if (event.nativeEvent.event === 'edit') onEditAction()
    else if (event.nativeEvent.event === 'delete') onDeleteAction()
  }

  const chips = (
    <View style={styles.chips}>
      <StaticPill label={t('home.chipDuration', { duration: durationHuman })} />
      <StaticPill label={t('home.chipVolume', { volume: volumeHuman })} />
      {workout.prCount > 0 ? <StaticPill selected label={t('home.chipRecords', { count: workout.prCount })} /> : null}
    </View>
  )

  if (compact) {
    return (
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityActions={actions} onAccessibilityAction={onAction} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}>
        <Card material={chrome ? 'chrome' : 'opaque'} style={styles.compact}>
          <View style={styles.compactRow}>
            <Text variant="headline" numberOfLines={1} style={styles.title}>
              {workout.title}
            </Text>
            <Text variant="caption" tone="t3">
              {dateCaption(workout.startedAt, locale, t)}
            </Text>
          </View>
          {chips}
          {workout.importSource === 'strava' ? (
            <Text variant="micro" tone="t3">
              {t('strava.poweredBy')}
            </Text>
          ) : null}
        </Card>
      </PressableScale>
    )
  }

  // No Pressable may nest inside the navigation Pressable: an inner pressable
  // claims the touch responder (RN Pressability: every enabled Pressable does,
  // even with no onPress — Chip always renders one), so the card onPress would
  // never fire for taps landing on it. The ⋯ is a sibling, absolutely
  // positioned over the header's reserved slot (G-066).
  return (
    <View style={styles.shell}>
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityActions={actions} onAccessibilityAction={onAction} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}>
        <Card material={chrome ? 'chrome' : 'opaque'} style={styles.card}>
          <View style={styles.header}>
            <Text variant="headline" numberOfLines={1} style={styles.title}>
              {workout.title}
            </Text>
          </View>
          <Text variant="caption" tone="t3">
            {t('home.cardMeta', { relative: dateCaption(workout.startedAt, locale, t), duration: durationHuman })}
          </Text>
          {chips}
          {preview ? (
            <View style={styles.preview}>
              {preview.exercises.slice(0, 3).map((e) => (
                <Text key={e.exerciseId} variant="bodySm" tone="t2" numberOfLines={1}>
                  {t('home.exerciseLine', { count: e.setCount, name: names.get(e.exerciseId) ?? e.exerciseId })}
                </Text>
              ))}
            </View>
          ) : null}
          {preview && preview.exerciseCount > 3 ? (
            <Text variant="caption" tone="t3">
              {t('home.seeAllExercises', { count: preview.exerciseCount })}
            </Text>
          ) : null}
          {workout.importSource === 'strava' ? (
            <Text variant="micro" tone="t3">
              {t('strava.poweredBy')}
            </Text>
          ) : null}
          {photo ? <Image source={{ uri: photo }} cachePolicy="disk" contentFit="cover" transition={150} style={styles.photo} /> : null}
        </Card>
      </PressableScale>
      <MenuView actions={menuActions} onPressAction={onPressAction} style={styles.more}>
        <View style={[styles.moreTrigger, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
          <IconMoreHorizontal size={20} color={c.t1} />
        </View>
      </MenuView>
    </View>
  )
})

/**
 * Non-interactive pill with the Chip sm look (same height, padding, radius).
 * Used inside the navigation Pressable where a real Chip — always a Pressable
 * itself — would swallow the card tap (G-066). Shared Chip is untouched.
 */
function StaticPill({ label, selected }: { label: string; selected?: boolean }) {
  const { c } = useTheme()
  return (
    <View style={[styles.pill, { backgroundColor: selected ? c.primary : 'transparent', borderColor: c.line }]}>
      <Text variant="caption" tone={selected ? 'ink' : 't1'}>
        {label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  shell: { position: 'relative' },
  more: { position: 'absolute', top: space.lg, right: space.lg },
  moreTrigger: { width: 44, height: 44, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  card: { gap: space.sm },
  compact: { gap: space.xs, minHeight: 72 },
  compactRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingRight: 48 },
  title: { flex: 1 },
  chips: { flexDirection: 'row', gap: space.sm },
  pill: { height: 28, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  preview: { gap: space.xs },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
})
