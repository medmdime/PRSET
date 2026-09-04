import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from 'expo-router'
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated'

import { Silhouette } from '@/components/silhouette/Silhouette'
import { Text } from '@/components/ui/Text'
import { initials, mediaFrames, prefetchMediaKey } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { EASE_IN_OUT, EASE_OUT } from '@/theme/motion'
import { radius, space } from '@/theme/tokens'

const AnimatedImage = Animated.createAnimatedComponent(Image)

/** 500 ms crossfade flipping every 1.2 s (700 ms hold on each frame). */
const CROSSFADE_MS = 500
const HOLD_MS = 700
/** Open transition from a row tap: scale 0.94 → 1 + fade over 260 ms. */
const ENTER_MS = 260
const ENTER_SCALE = 0.94

/**
 * Exercise page header (H-005): 16:9 radius 16. When the exercise has
 * free-exercise-db frames, loops them with a 500 ms crossfade every 1.2 s
 * while the page is focused (static frame 0 on reduce motion or blur).
 * The silhouette fallback stays when unmapped. Mount plays the open
 * transition (scale 0.94 → 1 + fade, 260 ms EASE_OUT).
 */
export function ExerciseMedia({ mediaKey, primary, secondary, name }: { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
  const { c } = useTheme()
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const frames = !failed ? mediaFrames(mediaKey) : null
  const frame1Opacity = useSharedValue(0)
  const enterScale = useSharedValue(1)
  const frameStyle = useAnimatedStyle(() => ({ opacity: frame1Opacity.get() }))
  const enterStyle = useAnimatedStyle(() => ({ transform: [{ scale: enterScale.get() }] }))

  // Open transition on mount (H-005 §4).
  useEffect(() => {
    if (reduceMotion) return
    enterScale.set(ENTER_SCALE)
    enterScale.set(withTiming(1, { duration: ENTER_MS, easing: EASE_OUT }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Loop while focused; park on frame 0 otherwise. Both frames are prefetched
  // on open without blocking the UI — failures stay silent (fallback below).
  useEffect(() => {
    if (frames == null) return
    void prefetchMediaKey(mediaKey, true)
    if (!focused || reduceMotion) {
      frame1Opacity.set(withTiming(0, { duration: 200, easing: EASE_IN_OUT }))
      return
    }
    frame1Opacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: CROSSFADE_MS, easing: EASE_IN_OUT }),
          withDelay(HOLD_MS, withTiming(1, { duration: 0 })),
          withTiming(0, { duration: CROSSFADE_MS, easing: EASE_IN_OUT }),
          withDelay(HOLD_MS, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    )
    return () => {
      frame1Opacity.set(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, reduceMotion, mediaKey])

  if (frames == null) {
    // Placeholder when there is no media or the CDN cannot be reached (no base URL,
    // no network): never an empty rectangle (T-045 §4, F-011 §4).
    const hasMuscles = (primary?.length ?? 0) > 0 || (secondary?.length ?? 0) > 0
    return (
      <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(ENTER_MS).easing(EASE_OUT)} style={enterStyle}>
        <View style={[styles.placeholder, { backgroundColor: c.s1 }]}>
          {hasMuscles ? <Silhouette primary={primary} secondary={secondary} width={200} /> : <Text variant="numLg" tone="t3">{initials(name ?? '')}</Text>}
        </View>
      </Animated.View>
    )
  }
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(ENTER_MS).easing(EASE_OUT)} style={[styles.mediaWrap, enterStyle]}>
      <Image
        source={{ uri: frames[0] }}
        cachePolicy="disk"
        contentFit="cover"
        transition={200}
        recyclingKey={mediaKey ?? ''}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
        onError={() => setFailed(true)}
      />
      <AnimatedImage
        source={{ uri: frames[1] }}
        cachePolicy="disk"
        contentFit="cover"
        transition={200}
        recyclingKey={`${mediaKey ?? ''}:1`}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }, frameStyle]}
        onError={() => setFailed(true)}
      />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  mediaWrap: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden' },
  placeholder: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', padding: space.lg, borderRadius: radius.lg },
})
