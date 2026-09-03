import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { useTheme } from '@/theme/ThemeProvider'

const OPACITIES = [0.08, 0.25, 0.45, 0.7, 0.95]

export function WeekHeatmap({ weeks, onPress }: { weeks: { key: string; level: 0 | 1 | 2 | 3 | 4 }[]; onPress?: (key: string) => void }) {
  const { c } = useTheme()
  return (
    <View style={styles.row}>
      {weeks.map((w) => (
        <Pressable key={w.key} onPress={() => onPress?.(w.key)} style={[styles.cell, { backgroundColor: c.t1, opacity: OPACITIES[w.level] }]} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  cell: { width: 12, height: 12, borderRadius: 2 },
})
