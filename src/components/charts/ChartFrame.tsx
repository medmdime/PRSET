import React from 'react'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui/Text'
import { EmptyState } from '@/components/ui/EmptyState'

export function ChartFrame({ title, subtitle, headline, delta, empty, children, height = 180 }: { title?: string; subtitle?: string; headline?: string; delta?: string; empty?: boolean; children: React.ReactNode; height?: number }) {
  if (empty) {
    return <EmptyState title="Commence une séance pour voir tes stats" body={subtitle} cta={{ title: 'Commencer une séance', onPress: () => {} }} />
  }
  return (
    <View style={styles.container}>
      {title ? <Text variant="headline">{title}</Text> : null}
      {subtitle ? <Text variant="caption" tone="t3">{subtitle}</Text> : null}
      {headline ? (
        <View style={styles.headlineRow}>
          <Text variant="numLg">{headline}</Text>
          {delta ? <Text variant="caption">{delta}</Text> : null}
        </View>
      ) : null}
      <View style={[styles.chart, { height }]}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 8, padding: 12 },
  headlineRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chart: { justifyContent: 'center', alignItems: 'center' },
})
