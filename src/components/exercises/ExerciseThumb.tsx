import React, { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'
import { initials, mediaUrl } from '@/lib/media'
import { radius } from '@/theme/tokens'

const failed = new Set<string>()

export function ExerciseThumb({ name, mediaKey, size = 40, playOnPress }: { name: string; mediaKey: string | null; size?: number; playOnPress?: boolean }) {
  const { c } = useTheme()
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  const key = mediaKey ?? ''
  const hasFailed = failed.has(key)
  const thumb = mediaUrl(mediaKey, 'thumb')
  const gif = mediaUrl(mediaKey, 'gif')
  const uri = playing && gif ? gif : thumb
  const showImage = uri && !hasFailed && !error

  const onPress = () => {
    if (!playOnPress || !gif) return
    setPlaying(true)
    setTimeout(() => setPlaying(false), 3000)
  }

  return (
    <Pressable onPress={onPress} style={[styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]}>
      {showImage ? (
        <Image
          source={{ uri: uri! }}
          cachePolicy="disk"
          contentFit="cover"
          transition={150}
          recyclingKey={key}
          autoplay={playing}
          style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]}
          onError={() => {
            failed.add(key)
            setError(true)
          }}
        />
      ) : null}
      <View style={styles.initials}>
        <Text variant="caption" tone="t3">
          {initials(name)}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { alignItems: 'center', justifyContent: 'center' },
})
