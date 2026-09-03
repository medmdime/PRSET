import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'

import { Silhouette } from '@/components/silhouette/Silhouette'
import { mediaUrl } from '@/lib/media'
import { useTheme } from '@/theme/ThemeProvider'
import type { Muscle } from '@/domain/enums'
import { radius, space } from '@/theme/tokens'

export function ExerciseMedia({ mediaKey, primary, secondary }: { mediaKey: string | null; primary?: Muscle[]; secondary?: Muscle[] }) {
  const { c } = useTheme()
  const uri = mediaUrl(mediaKey, 'gif')
  if (uri) {
    return <Image source={{ uri }} cachePolicy="disk" contentFit="cover" autoplay style={styles.media} />
  }
  return (
    <View style={[styles.placeholder, { backgroundColor: c.s1 }]}>
      <Silhouette primary={primary} secondary={secondary} width={200} />
    </View>
  )
}

const styles = StyleSheet.create({
  media: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md },
  placeholder: { alignItems: 'center', justifyContent: 'center', padding: space.lg, borderRadius: radius.md },
})
