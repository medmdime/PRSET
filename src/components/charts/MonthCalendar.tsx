import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { useTheme } from '@/theme/ThemeProvider'

export function MonthCalendar({ month, days, onPressDay, weekStart = 'monday' }: { month: Date; days: Record<string, { intensity: number }>; onPressDay: (key: string) => void; weekStart?: string }) {
  const { c } = useTheme()
  const year = month.getFullYear()
  const mon = month.getMonth()
  const first = new Date(year, mon, 1).getDay()
  const offset = weekStart === 'monday' ? (first === 0 ? 6 : first - 1) : first
  const daysInMonth = new Date(year, mon + 1, 0).getDate()
  const cells: string[] = []
  for (let i = 0; i < offset; i++) cells.push('')
  for (let d = 1; d <= daysInMonth; d++) cells.push(`${year}-${String(mon + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  return (
    <View style={styles.container}>
      <Text variant="headline">{month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</Text>
      <View style={styles.grid}>
        {cells.map((key, idx) => {
          const intensity = key ? days[key]?.intensity ?? 0 : 0
          const size = 4 + intensity * 2
          return (
            <Pressable key={idx} onPress={() => key && onPressDay(key)} style={[styles.cell, { width: 32, height: 32 }]}>
              {key ? <View style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.t1, opacity: 0.2 + intensity * 0.2 }]} /> : null}
              <Text variant="caption">{key ? key.slice(-2) : ''}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute' },
})
