import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'

export function LineChart({ data, height = 180 }: { data: { t: number; v: number }[]; height?: number }) {
  const { c } = useTheme()
  if (data.length === 0) return <View style={[styles.empty, { height }]} />
  return (
    <View style={[styles.container, { height, borderColor: c.line }]}>
      <View style={[styles.line, { backgroundColor: c.t1 }]} />
      <View style={styles.points}>
        {data.slice(0, 5).map((p, i) => (
          <Pressable key={i} style={[styles.point, { backgroundColor: c.t1 }]} />
        ))}
      </View>
      <Text variant="caption" tone="t3">
        {data.length} points
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { borderWidth: 1, borderRadius: 8, padding: 12, gap: 8 },
  empty: { justifyContent: 'center', alignItems: 'center' },
  line: { height: 2.5, borderRadius: 2 },
  points: { flexDirection: 'row', gap: 4 },
  point: { width: 6, height: 6, borderRadius: 3 },
})
