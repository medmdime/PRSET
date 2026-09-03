import React from 'react'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'

export function DonutChart({ data, centerLabel }: { data: { key: string; label: string; value: number }[]; centerLabel?: string }) {
  const { c } = useTheme()
  const total = data.reduce((a, b) => a + b.value, 0)
  const max = data.reduce((a, b) => (b.value > a.value ? b : a), data[0] ?? { value: 0, label: '' })
  return (
    <View style={styles.container}>
      <View style={[styles.donut, { borderColor: c.t1 }]}>
        <Text variant="numLg">{centerLabel ?? (max ? `${Math.round((max.value / total) * 100)}%` : '0%')}</Text>
      </View>
      <View style={styles.legend}>
        {data.map((d) => (
          <View key={d.key} style={styles.row}>
            <Text variant="caption">{d.label}</Text>
            <Text variant="caption" tone="t3">
              {Math.round((d.value / total) * 100)}% · {d.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 12 },
  donut: { width: 120, height: 120, borderRadius: 60, borderWidth: 18, alignItems: 'center', justifyContent: 'center' },
  legend: { gap: 4, width: '100%' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
})
