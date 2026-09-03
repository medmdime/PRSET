import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'

import { Silhouette } from '@/components/silhouette/Silhouette'
import { Text } from '@/components/ui/Text'
import { initials, mediaUrl } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { radius, space } from '@/theme/tokens'

export function ExerciseMedia({ mediaKey, primary, secondary, name }: { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[]; name?: string | null }) {
  const { c } = useTheme()
  const [failed, setFailed] = useState(false)
  const uri = mediaUrl(mediaKey, 'gif')
  if (uri && !failed) {
    return <Image source={{ uri }} cachePolicy="disk" contentFit="cover" autoplay onError={() => setFailed(true)} style={styles.media} />
  }
  // Placeholder when there is no media or the CDN cannot be reached (no base URL,
  // no network): never an empty rectangle (T-045 §4, F-011 §4).
  const hasMuscles = (primary?.length ?? 0) > 0 || (secondary?.length ?? 0) > 0
  return (
    <View style={[styles.placeholder, { backgroundColor: c.s1 }]}>
      {hasMuscles ? <Silhouette primary={primary} secondary={secondary} width={200} /> : <Text variant="numLg" tone="t3">{initials(name ?? '')}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  media: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md },
  placeholder: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', padding: space.lg, borderRadius: radius.md },
})