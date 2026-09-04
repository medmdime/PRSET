import React, { useMemo } from 'react'
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Image } from 'expo-image'
import * as DropdownMenu from '@rn-primitives/dropdown-menu'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { Card } from '@/components/ui/Card'
import { PressableScale } from '@/components/ui/PressableScale'
import { IconMoreHorizontal } from '@/components/ui/icons'
import { Text } from '@/components/ui/Text'
import { formatDurationHuman, formatWeight } from '@/domain/calc'
import { useExerciseIndex } from '@/hooks/use-exercise-index'
import { haptics } from '@/lib/haptics'
import { useLocale } from '@/lib/locale'
import { dateCaption } from '@/lib/date-caption'
import type { Workout } from '@/db/schema'
import type { WorkoutCardPreview } from '@/db/repo/workouts'
import { useSettings } from '@/store/settings'
import { useTheme } from '@/theme/ThemeProvider'
import { PRESS_SCALE, spring } from '@/theme/motion'
import { radius, space } from '@/theme/tokens'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

interface WorkoutCardProps {
  workout: Workout
  preview?: WorkoutCardPreview
  onShare?: () => void
  onEdit?: () => void
  onDelete?: () => void
  compact?: boolean
}

export const WorkoutCard = React.memo(function WorkoutCard({ workout, preview, onShare, onEdit, onDelete, compact }: WorkoutCardProps) {
  const { t } = useTranslation()
  const locale = useLocale()
  const router = useRouter()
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

  const onShareAction = onShare ?? (() => {})
  const onEditAction = onEdit ?? (() => {})
  const onDeleteAction = onDelete ?? (() => {})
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
        <Card style={styles.compact}>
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
  // positioned over the header's reserved slot (G-066). It is the trigger of
  // this card's own DropdownMenu (H-001): the primitive measures the trigger
  // itself on press, so there is no measured-position hack and no effect that
  // toggles open state.
  return (
    <View style={styles.shell}>
      <PressableScale accessibilityRole="button" accessibilityLabel={a11yLabel} accessibilityActions={actions} onAccessibilityAction={onAction} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}>
        <Card style={styles.card}>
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
      <CardMenu onShare={onShareAction} onEdit={onEditAction} onDelete={onDeleteAction} />
    </View>
  )
})

/**
 * The card ⋯ menu: exactly Partager / Modifier / Supprimer (spec 02-home).
 * The ⋯ pressable is the primitive's own trigger (`asChild` over a plain
 * RN Pressable — a component without ref forwarding would leave the trigger
 * unmeasured and the Portal would stay null), so the menu is anchored to the
 * ⋯ and opens on press with no open-state effect. Items and the backdrop
 * close it (`closeOnPress` defaults). The card stays presentational: the
 * actions come through props.
 */
function CardMenu({ onShare, onEdit, onDelete }: { onShare: () => void; onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }))

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('common.moreActions')}
          onPressIn={() => {
            scale.set(withSpring(PRESS_SCALE, spring('ui')))
            haptics.light()
          }}
          onPressOut={() => {
            scale.set(withSpring(1, spring('ui')))
          }}
          style={[styles.more, { borderColor: c.line }, animated]}
        >
          <IconMoreHorizontal size={20} color={c.t1} />
        </AnimatedPressable>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Overlay style={StyleSheet.absoluteFill} />
        <DropdownMenu.Content
          side="bottom"
          align="end"
          sideOffset={8}
          style={{ minWidth: 200, padding: space.xs, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, backgroundColor: c.s2, borderColor: c.line }}
        >
          <DropdownMenu.Item textValue={t('common.share')} onPress={onShare} style={styles.menuItem}>
            <Text variant="bodySm">{t('common.share')}</Text>
          </DropdownMenu.Item>
          <DropdownMenu.Item textValue={t('common.edit')} onPress={onEdit} style={styles.menuItem}>
            <Text variant="bodySm">{t('common.edit')}</Text>
          </DropdownMenu.Item>
          <DropdownMenu.Item textValue={t('common.delete')} onPress={onDelete} style={styles.menuItem}>
            <Text variant="bodySm" tone="fail">
              {t('common.delete')}
            </Text>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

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
  more: { position: 'absolute', top: space.lg, right: space.lg, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, backgroundColor: 'transparent' },
  menuItem: { paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 44, justifyContent: 'center', borderRadius: radius.sm },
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
