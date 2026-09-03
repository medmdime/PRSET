import React from 'react'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'

export function BarChart({ data, goal }: { data: { key: string; label: string; v: number; dim?: boolean }[]; goal?: number }) {
  const { c } = useTheme()
  const max = Math.max(...data.map((d) => d.v), goal ?? 0, 1)
  return (
    <View style={styles.container}>
      {goal != null && <View style={[styles.goal, { backgroundColor: c.t2 }]} />}
      <View style={styles.bars}>
        {data.map((d) => (
          <View key={d.key} style={styles.barWrap}>
            <View style={[styles.bar, { height: Math.max(4, (d.v / max) * 100), backgroundColor: c.t1, opacity: d.dim ? 0.35 : 1, borderRadius: 6 }]} />
            <Text variant="caption" tone="t3">
              {d.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  goal: { height: 1, borderStyle: 'dashed' },
  bars: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', height: 120 },
  barWrap: { flex: 1, alignItems: 'center', gap: 4 },
  bar: { width: '60%' },
})
