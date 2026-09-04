import React, { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useReducedMotion } from 'react-native-reanimated'

import { Silhouette } from '@/components/silhouette/Silhouette'
import { Text } from '@/components/ui/Text'
import { initials, mediaUrl, prefetchMedia } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { radius, space } from '@/theme/tokens'

export function ExerciseMedia({ mediaKey, primary, secondary, name }: { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
  const gif = mediaUrl(mediaKey, 'gif')
  if (gif) {
    // `key` remounts the header when the exercise changes, resetting its state.
    return <GifHeader key={gif} gif={gif} mediaKey={mediaKey} primary={primary} secondary={secondary} name={name} />
  }
  return <MediaPlaceholder primary={primary} secondary={secondary} name={name} />
}

/**
 * 16:9 veil container with the (square) GIF centred on it. The GIF loops
 * natively (expo-image) unless the user prefers reduced motion. The silhouette
 * placeholder stays up until the first frame loads; it is also the fallback
 * when the CDN cannot be reached (never an empty rectangle — T-045 §4, F-011 §4).
 */
function GifHeader({ gif, mediaKey, primary, secondary, name }: { gif: string; mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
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
        cachePolicy="disk"
        contentFit="contain"
        autoplay={!reduceMotion}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        style={styles.media}
      />
    </View>
  )
}

function MediaPlaceholder({ primary, secondary, name }: { primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
  const { c } = useTheme()
  const hasMuscles = (primary?.length ?? 0) > 0 || (secondary?.length ?? 0) > 0
  return (
    <View style={[styles.placeholder, { backgroundColor: c.s1 }]}>
      {hasMuscles ? <Silhouette primary={primary} secondary={secondary} width={200} /> : <Text variant="numLg" tone="t3">{initials(name ?? '')}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  mediaWrap: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden' },
  media: { width: '100%', height: '100%' },
  placeholderFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', padding: space.lg, borderRadius: radius.lg },
})
