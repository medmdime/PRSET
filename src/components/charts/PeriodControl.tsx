import React from 'react'

import { SegmentedControl } from '@/components/ui/SegmentedControl'
import type { Period } from './period'

export function PeriodControl({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <SegmentedControl
      options={(['8S', '3M', '6M', '1A', 'all'] as Period[]).map((p) => ({ key: p, label: p }))}
      value={value}
      onChange={(k) => onChange(k as Period)}
    />
  )
}
