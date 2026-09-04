import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'
import { initials, mediaUrl } from '@/lib/media'
import { radius } from '@/theme/tokens'

const failed = new Set<string>()

export function ExerciseThumb({ name, mediaKey, size = 40, playOnPress }: { name: string; mediaKey: string | null; size?: number; playOnPress?: boolean }) {
  const { c } = useTheme()
  const { t } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])
  const key = mediaKey ?? ''
  const hasFailed = failed.has(key)
  const thumb = mediaUrl(mediaKey, 'thumb')
  const gif = mediaUrl(mediaKey, 'gif')
  const uri = playing && gif ? gif : thumb
  const showImage = uri && !hasFailed && !error
  const playable = !!playOnPress && !!gif

  const onPress = () => {
    if (!playable) return
    setPlaying(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setPlaying(false), 3000)
  }

  const content = (
    <>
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
    </>
  )

  if (!playable) {
    return <View style={[styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]}>{content}</View>
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('exercises.playMedia')}
      onPress={onPress}
      style={[styles.container, { width: size, height: size, borderRadius: radius.md, backgroundColor: c.s2 }]}
    >
      {content}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { alignItems: 'center', justifyContent: 'center' },
})
