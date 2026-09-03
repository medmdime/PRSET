import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { Sheet, type SheetHandle } from '@/components/ui/Sheet'
import { Text } from '@/components/ui/Text'
import { IconCheck } from '@/components/ui/icons'
import { radius, space } from '@/theme/tokens'

export function EnumPicker<T extends string>({
  title,
  options,
  labels,
  value,
  multi,
  onChange,
}: {
  title: string
  options: T[]
  labels: (v: T) => string
  value: T | T[]
  multi?: boolean
  onChange: (v: T | T[]) => void
}) {
  const ref = React.useRef<SheetHandle>(null)
  const isSelected = (o: T) => (multi ? (value as T[]).includes(o) : value === o)
  return (
    <>
      <Pressable onPress={() => ref.current?.present()} style={styles.trigger}>
        <Text variant="bodySm">{title}: {multi ? (value as T[]).map(labels).join(', ') || '—' : labels(value as T)}</Text>
      </Pressable>
      <Sheet ref={ref} snapPoints={['50%']}>
        <View style={styles.content}>
          <Text variant="headline">{title}</Text>
          {options.map((o) => (
            <Pressable
              key={o}
              onPress={() => {
                if (multi) {
                  const arr = value as T[]
                  const next = arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o]
                  onChange(next as never)
                } else {
                  onChange(o as never)
                  ref.current?.dismiss()
                }
              }}
              style={styles.row}
            >
              <Text variant="bodySm">{labels(o)}</Text>
              {isSelected(o) ? <IconCheck size={16} /> : null}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  trigger: { padding: space.md, borderWidth: 1, borderRadius: radius.sm },
  content: { gap: space.sm, padding: space.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
})
