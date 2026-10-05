import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from 'expo-router'
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'

import { illustrationFrames, type IllustrationFrames } from '@/components/exercises/illustration'
import { IllustrationPlayer } from '@/components/exercises/IllustrationPlayer'
import { Silhouette } from '@/components/silhouette/Silhouette'
import { Text } from '@/components/ui/Text'
import { initials, mediaUrl } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { EASE_OUT } from '@/theme/motion'
import { radius, space } from '@/theme/tokens'

/** Open transition from a row tap: scale 0.94 → 1 + fade over 260 ms (H-005 §4). */
const ENTER_MS = 260
const ENTER_SCALE = 0.94

type MediaProps = { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }

/**
 * Exercise page header: 16:9, radius 16, on the `s1` veil.
 * - Catalogue exercise with an illustration (`wg:` key): the bundled line
 *   drawing, tinted with the text colour, its three frames looping
 *   1 → 2 → 3 → 2 → … while the page is focused. Static first frame when the
 *   user prefers reduced motion or the page is not focused.
 * - Custom exercise with a user photo: the photo.
 * - Anything else: the anatomical silhouette, or the initials (never an
 *   empty rectangle — T-045 §4, F-011 §4).
 */
export function ExerciseMedia({ mediaKey, primary, secondary, name }: MediaProps) {
  const frames = illustrationFrames(mediaKey)
  if (frames) return <IllustrationHeader frames={frames} />
  const photo = mediaUrl(mediaKey)
  // `key` remounts the header when the exercise changes, resetting its state.
  if (photo) return <PhotoHeader key={photo} photo={photo} primary={primary} secondary={secondary} name={name} />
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

function IllustrationHeader({ frames }: { frames: IllustrationFrames }) {
  const { c } = useTheme()
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()
  const enterStyle = useEnterScale(!!reduceMotion)
  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeIn.duration(ENTER_MS).easing(EASE_OUT)}
      style={[styles.mediaWrap, { backgroundColor: c.s1 }, enterStyle]}
    >
      <IllustrationPlayer frames={frames} color={c.t1} mode={focused && !reduceMotion ? 'loop' : 'still'} inset={space.md} />
    </Animated.View>
  )
}

/**
 * A user photo on the veil. The silhouette placeholder stays up until the
 * photo is decoded; it is also the fallback when the file cannot be read.
 */
function PhotoHeader({ photo, primary, secondary, name }: { photo: string } & Omit<MediaProps, 'mediaKey'>) {
  const { c } = useTheme()
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (failed) return <MediaPlaceholder primary={primary} secondary={secondary} name={name} />
  return (
    <View style={[styles.mediaWrap, { backgroundColor: c.s1 }]}>
      {!loaded ? (
        <View style={styles.placeholderFill}>
          <Silhouette primary={primary} secondary={secondary} width={200} />
        </View>
      ) : null}
      <Image
        source={{ uri: photo }}
        cachePolicy="memory-disk"
        contentFit="contain"
        transition={150}
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          if (__DEV__) console.warn('[media]', photo, e.error)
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
  // No picture for this exercise: never an empty rectangle (T-045 §4, F-011 §4).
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
