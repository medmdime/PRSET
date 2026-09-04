import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'
import { initials, mediaFrames } from '@/lib/media'
import { EASE_IN_OUT } from '@/theme/motion'
import { radius } from '@/theme/tokens'

const AnimatedImage = Animated.createAnimatedComponent(Image)

const failed = new Set<string>()

/** 600 ms crossfades for 3 s (five flips), then back to frame 0. */
const CROSSFADE_MS = 600
const SETTLE_MS = 3200

/**
 * Exercise thumbnail (H-005): 44×44 radius 12 (40 in the logger), frame 0 of
 * the free-exercise-db pair on disk cache, initials placeholder until loaded
 * and when unmapped/offline. Tap crossfades frame 0 ↔ frame 1 on the UI
 * thread (Reanimated opacity, EASE_IN_OUT), then settles back on frame 0.
 * Static when reduce motion is on.
 */
export function ExerciseThumb({ name, mediaKey, size = 44, playOnPress }: { name: string; mediaKey: string | null; size?: number; playOnPress?: boolean }) {
  const { c } = useTheme()
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frame1Opacity = useSharedValue(0)
  const frameStyle = useAnimatedStyle(() => ({ opacity: frame1Opacity.get() }))
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const key = mediaKey ?? ''
  const frames = mediaFrames(mediaKey)
  const blocked = failed.has(key) || error
  const playable = !!playOnPress && frames != null && !blocked && !reduceMotion

  const onPress = () => {
    if (!playable || frames == null) return
    setPlaying(true)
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
    timer.current = setTimeout(() => setPlaying(false), SETTLE_MS)
  }

  const onImageError = () => {
    failed.add(key)
    setError(true)
  }

  const content = (
    <>
      <View style={styles.initials}>
        <Text variant="caption" tone="t3">
          {initials(name)}
        </Text>
      </View>
      {frames != null && !blocked ? (
        <>
          <Image
            source={{ uri: frames[0] }}
            cachePolicy="disk"
            contentFit="cover"
            transition={200}
            recyclingKey={key}
            style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
            onError={onImageError}
          />
          <AnimatedImage
            source={{ uri: frames[1] }}
            cachePolicy="disk"
            contentFit="cover"
            transition={200}
            recyclingKey={`${key}:1`}
            style={[StyleSheet.absoluteFill, { borderRadius: radius.md }, frameStyle]}
            onError={onImageError}
          />
        </>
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
