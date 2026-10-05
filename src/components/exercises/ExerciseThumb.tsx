import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useReducedMotion } from 'react-native-reanimated'

import { illustrationFrames } from '@/components/exercises/illustration'
import { ILLUSTRATION_CYCLE_MS, IllustrationPlayer } from '@/components/exercises/IllustrationPlayer'
import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'
import { initials, mediaUrl } from '@/lib/media'
import { radius } from '@/theme/tokens'

/** User photos that failed to load, so a recycled tile does not retry them on every pass. */
const failed = new Set<string>()

/** The figure keeps a little air inside the tile: 1/14 of its side on each edge (3 pt at 44). */
const INSET_RATIO = 1 / 14

/**
 * Exercise thumbnail: a `size` × `size` tile, radius 12, on the `s2` veil
 * (44 in lists, 40 in the logger, 56 on routine pages).
 * - Catalogue exercise with an illustration (`wg:` key): the first frame of
 *   the bundled line drawing, tinted with the text colour — no white box, the
 *   same in dark and light. It is a local asset decoded and cached natively
 *   (expo-image), so a recycled list row costs one image, no network and no
 *   work in JavaScript. With `playOnPress`, a tap plays the three frames once
 *   (1 → 2 → 3 → 2 → 1) and settles back on the first; not when reduce motion
 *   is on.
 * - Custom exercise with a user photo (`file://` / `http(s)://`): the photo.
 * - Anything else: the initials.
 *
 * Lists recycle this component: the same instance shows another exercise as
 * the list scrolls. "Playing" and "failed" are therefore remembered per media
 * key, so a recycled tile never inherits the previous exercise's state.
 */
export function ExerciseThumb({ name, mediaKey, size = 44, playOnPress }: { name: string; mediaKey: string | null; size?: number; playOnPress?: boolean }) {
  const { c } = useTheme()
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const key = mediaKey ?? ''
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const playing = playingKey === key
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    // Unmount, or the tile was recycled to another exercise: stop the tap-play.
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [key])

  const frames = illustrationFrames(mediaKey)
  const photo = frames == null && !failed.has(key) && errorKey !== key ? mediaUrl(mediaKey, 'thumb') : null
  const playable = !!playOnPress && frames != null && !reduceMotion

  const onPress = () => {
    if (!playable || playing) return
    setPlayingKey(key)
    if (timer.current) clearTimeout(timer.current)
    // One cycle, plus a margin for the two extra frames to decode on the first play.
    timer.current = setTimeout(() => setPlayingKey(null), ILLUSTRATION_CYCLE_MS + 400)
  }

  const content = frames ? (
    <IllustrationPlayer frames={frames} color={c.t1} mode={playing && playable ? 'once' : 'still'} inset={Math.round(size * INSET_RATIO)} />
  ) : photo ? (
    <>
      <Text variant="caption" tone="t3">
        {initials(name)}
      </Text>
      <Image
        source={{ uri: photo }}
        cachePolicy="memory-disk"
        priority="low"
        contentFit="cover"
        transition={0}
        recyclingKey={key}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
        onError={(event) => {
          if (__DEV__) console.warn('[media]', photo, event.error)
          failed.add(key)
          setErrorKey(key)
        }}
      />
    </>
  ) : (
    <Text variant="caption" tone="t3">
      {initials(name)}
    </Text>
  )

  const tile = [styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]
  if (!playable) return <View style={tile}>{content}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('exercises.playMedia')} accessibilityState={{ busy: playing }} onPress={onPress} style={tile}>
      {content}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
})
