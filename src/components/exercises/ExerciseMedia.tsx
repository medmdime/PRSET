import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from 'expo-router'
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated'

import { Silhouette } from '@/components/silhouette/Silhouette'
import { Text } from '@/components/ui/Text'
import { initials, mediaFrames, mediaUrl, prefetchMedia, prefetchMediaKey } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { EASE_IN_OUT, EASE_OUT } from '@/theme/motion'
import { radius, space } from '@/theme/tokens'

const AnimatedImage = Animated.createAnimatedComponent(Image)

/** 500 ms crossfade flipping every 1.2 s (700 ms hold on each frame, H-005). */
const CROSSFADE_MS = 500
const HOLD_MS = 700
/** Open transition from a row tap: scale 0.94 → 1 + fade over 260 ms (H-005 §4). */
const ENTER_MS = 260
const ENTER_SCALE = 0.94

type MediaProps = { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }

/**
 * Exercise page header (H-005 + H-011): 16:9 radius 16.
 * - `fedb:` keys loop the two free-exercise-db frames with a 500 ms crossfade
 *   every 1.2 s while the page is focused (static frame 0 on reduce motion
 *   or blur), with the scale+fade open transition on mount.
 * - `gv:` (and legacy) keys loop the GIF natively (expo-image) unless the user
 *   prefers reduced motion, centred on the veil since the source is square.
 * - The silhouette fallback stays when unmapped or unreachable (never an
 *   empty rectangle — T-045 §4, F-011 §4).
 */
export function ExerciseMedia({ mediaKey, primary, secondary, name }: MediaProps) {
  const frames = mediaFrames(mediaKey)
  if (frames) {
    return <FramesHeader key={mediaKey} mediaKey={mediaKey} primary={primary} secondary={secondary} name={name} />
  }
  const gif = mediaUrl(mediaKey, 'gif')
  if (gif) {
    // `key` remounts the header when the exercise changes, resetting its state.
    return <GifHeader key={gif} gif={gif} mediaKey={mediaKey} primary={primary} secondary={secondary} name={name} />
  }
  return <MediaPlaceholder primary={primary} secondary={secondary} name={name} />
}

/** Open-transition scale (0.94 → 1 over 260 ms EASE_OUT, skipped on reduce motion). */
function useEnterScale(disabled: boolean) {
  const enterScale = useSharedValue(1)
  useEffect(() => {
    if (disabled) return
    enterScale.set(ENTER_SCALE)
    enterScale.set(withTiming(1, { duration: ENTER_MS, easing: EASE_OUT }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return useAnimatedStyle(() => ({ transform: [{ scale: enterScale.get() }] }))
}

function FramesHeader({ mediaKey, primary, secondary, name }: MediaProps) {
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const frames = !failed ? mediaFrames(mediaKey) : null
  const frame1Opacity = useSharedValue(0)
  const frameStyle = useAnimatedStyle(() => ({ opacity: frame1Opacity.get() }))
  const enterStyle = useEnterScale(!!reduceMotion)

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
    return <MediaPlaceholder primary={primary} secondary={secondary} name={name} />
  }

  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(ENTER_MS).easing(EASE_OUT)} style={[styles.mediaWrap, enterStyle]}>
      <Image
        source={{ uri: frames[0] }}
        cachePolicy="memory-disk"
        contentFit="cover"
        transition={150}
        recyclingKey={mediaKey ?? ''}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
        onError={(e) => {
          if (__DEV__) console.warn('[media]', frames[0], e.error)
          setFailed(true)
        }}
      />
      <AnimatedImage
        source={{ uri: frames[1] }}
        cachePolicy="memory-disk"
        contentFit="cover"
        transition={150}
        recyclingKey={`${mediaKey ?? ''}:1`}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }, frameStyle]}
        onError={(e) => {
          if (__DEV__) console.warn('[media]', frames[1], e.error)
          setFailed(true)
        }}
      />
    </Animated.View>
  )
}

/**
 * 16:9 veil container with the (square) GIF centred on it. The GIF loops
 * natively (expo-image) unless the user prefers reduced motion. The silhouette
 * placeholder stays up until the first frame loads; it is also the fallback
 * when the CDN cannot be reached (never an empty rectangle — T-045 §4, F-011 §4).
 */
function GifHeader({ gif, mediaKey, primary, secondary, name }: { gif: string } & MediaProps) {
  const { c } = useTheme()
  const reduceMotion = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    void prefetchMedia(mediaKey, 'gif')
  }, [mediaKey])
  if (failed) return <MediaPlaceholder primary={primary} secondary={secondary} name={name} />
  return (
    <View style={[styles.mediaWrap, { backgroundColor: c.s1 }]}>
      {!loaded ? (
        <View style={styles.placeholderFill}>
          <Silhouette primary={primary} secondary={secondary} width={200} />
        </View>
      ) : null}
      <Image
        source={{ uri: gif }}
        cachePolicy="memory-disk"
        contentFit="contain"
        transition={150}
        autoplay={!reduceMotion}
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          if (__DEV__) console.warn('[media]', gif, e.error)
          setFailed(true)
        }}
        style={styles.media}
      />
    </View>
  )
}

function MediaPlaceholder({ primary, secondary, name }: { primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
  const { c } = useTheme()
  const reduceMotion = useReducedMotion()
  const enterStyle = useEnterScale(!!reduceMotion)
  const hasMuscles = (primary?.length ?? 0) > 0 || (secondary?.length ?? 0) > 0
  // Placeholder when there is no media or the CDN cannot be reached (no base URL,
  // no network): never an empty rectangle (T-045 §4, F-011 §4).
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(ENTER_MS).easing(EASE_OUT)} style={enterStyle}>
      <View style={[styles.placeholder, { backgroundColor: c.s1 }]}>
        {hasMuscles ? <Silhouette primary={primary} secondary={secondary} width={200} /> : <Text variant="numLg" tone="t3">{initials(name ?? '')}</Text>}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  mediaWrap: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden' },
  media: { width: '100%', height: '100%' },
  placeholderFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', padding: space.lg, borderRadius: radius.lg },
})
