import React from 'react';
import { useTranslation } from 'react-i18next';

import { SegmentedControl } from '@/components/ui/SegmentedControl';

import { PERIODS, type Period } from './period';

export function PeriodControl({ value, onChange, options = PERIODS }: { value: Period; onChange: (p: Period) => void; options?: Period[] }) {
  const { t } = useTranslation();
  return (
    <SegmentedControl
      options={options.map((p) => ({ key: p, label: t(`periods.${p}`) }))}
      value={value}
      onChange={(k) => onChange(k as Period)}
    />
  );
}