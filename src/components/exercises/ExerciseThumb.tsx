import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'
import { initials, mediaFrames, mediaUrl } from '@/lib/media'
import { EASE_IN_OUT } from '@/theme/motion'
import { radius } from '@/theme/tokens'

const AnimatedImage = Animated.createAnimatedComponent(Image)

const failed = new Set<string>()

/** 600 ms crossfades for 3 s (five flips), then back to frame 0 (fedb tap-play, H-005). */
const CROSSFADE_MS = 600
const SETTLE_MS = 3200
/** gv: tap-play shows the GIF for 3 s, then back to the JPG still (H-011). */
const GIF_PLAY_MS = 3000

/**
 * Exercise thumbnail (H-005 + H-011): 44×44 radius 12 (40 in the logger),
 * initials placeholder until loaded and when unmapped/offline.
 * - `fedb:` keys: frame 0 of the free-exercise-db pair on disk cache; tap
 *   crossfades frame 0 ↔ frame 1 on the UI thread (Reanimated opacity,
 *   EASE_IN_OUT), then settles back on frame 0. Static when reduce motion is on.
 * - `gv:` (and legacy) keys: JPG still on disk cache; tap plays the GIF
 *   (expo-image animated) for 3 s, then returns to the still.
 *
 * Lists recycle this component: the same instance shows another exercise as
 * the list scrolls. "Playing" and "failed" are therefore remembered per media
 * key, and a running animation stops when the key changes, so a recycled tile
 * never inherits the previous exercise's state. The still shows without a
 * fade: a cached image is there on the first frame instead of fading in again
 * every time its row comes back on screen.
 */
export function ExerciseThumb({ name, mediaKey, size = 44, playOnPress }: { name: string; mediaKey: string | null; size?: number; playOnPress?: boolean }) {
  const { c } = useTheme()
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const key = mediaKey ?? ''
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const playing = playingKey === key
  const error = errorKey === key
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frame1Opacity = useSharedValue(0)
  const frameStyle = useAnimatedStyle(() => ({ opacity: frame1Opacity.get() }))
  useEffect(() => () => {
    // Unmount, or the tile was recycled to another exercise: stop the tap-play.
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    cancelAnimation(frame1Opacity)
    frame1Opacity.set(0)
  }, [key, frame1Opacity])

  const frames = mediaFrames(mediaKey)
  const blocked = failed.has(key) || error
  const thumb = !blocked ? mediaUrl(mediaKey, 'thumb') : null
  const gif = !blocked ? mediaUrl(mediaKey, 'gif') : null
  const isFedb = frames != null && !blocked
  const playableFedb = !!playOnPress && isFedb && !reduceMotion
  const playableGif = !!playOnPress && !isFedb && !!gif
  const playable = playableFedb || playableGif

  const onPress = () => {
    if (!playable) return
    if (isFedb && frames != null) {
      setPlayingKey(key)
      const ease = { duration: CROSSFADE_MS, easing: EASE_IN_OUT }
      frame1Opacity.set(
        withSequence(
          withTiming(1, ease),
          withTiming(0, ease),
          withTiming(1, ease),
          withTiming(0, ease),
          withTiming(1, ease),
          withTiming(0, { duration: 200, easing: EASE_IN_OUT }),
        ),
      )
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setPlayingKey(null), SETTLE_MS)
      return
    }
    if (gif == null) return
    setPlayingKey(key)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setPlayingKey(null), GIF_PLAY_MS)
  }

  const onImageError = (uri: string | null) => (event: { error: string }) => {
    if (__DEV__) console.warn('[media]', uri, event.error)
    failed.add(key)
    setErrorKey(key)
  }

  const uri = playing && gif ? gif : thumb
  const content = (
    <>
      <View style={styles.initials}>
        <Text variant="caption" tone="t3">
          {initials(name)}
        </Text>
      </View>
      {isFedb && frames != null ? (
        <>
          <Image
            source={{ uri: frames[0] }}
            cachePolicy="memory-disk"
            priority="low"
            contentFit="cover"
            transition={0}
            recyclingKey={key}
            style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
            onError={onImageError(frames[0])}
          />
          <AnimatedImage
            source={{ uri: frames[1] }}
            cachePolicy="memory-disk"
            priority="low"
            contentFit="cover"
            transition={0}
            recyclingKey={`${key}:1`}
            style={[StyleSheet.absoluteFill, { borderRadius: radius.md }, frameStyle]}
            onError={onImageError(frames[1])}
          />
        </>
      ) : uri ? (
        <Image
          source={{ uri }}
          cachePolicy="memory-disk"
          priority="low"
          contentFit="cover"
          transition={0}
          recyclingKey={key}
          autoplay={playing}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
          onError={onImageError(uri)}
        />
      ) : null}
    </>
  )

  if (!playable) {
    return <View style={[styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]}>{content}</View>
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('exercises.playMedia')}
      accessibilityState={{ busy: playing }}
      onPress={onPress}
      style={[styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]}
    >
      {content}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
})
