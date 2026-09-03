// PRSET monogram (spec 11 §11.1, ticket T-112 §4): a bold "P" whose bowl is
// crossed by a horizontal bar with two small plate rectangles at the ends —
// three visual groups (P, bar, plates) sharing one `fill`.

import React from 'react';
import Svg, { G, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export interface MonogramProps {
  size?: number;
  color?: string;
}

export function Monogram({ size = 64, color }: MonogramProps) {
  const { c } = useTheme();
  const fill = color ?? c.t1;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      accessibilityRole="image"
      accessibilityLabel="PRSET"
    >
      <G fill={fill}>
        {/* P: stem + bowl (top arm, outer side, mid arm). */}
        <Rect x={20} y={10} width={9} height={44} />
        <Rect x={20} y={10} width={25} height={9} />
        <Rect x={36} y={10} width={9} height={24} />
        <Rect x={20} y={25} width={25} height={9} />
        {/* Bar crossing the bowl. */}
        <Rect x={10} y={29} width={44} height={6} rx={3} />
        {/* Plates at the ends of the bar. */}
        <Rect x={5} y={24} width={6} height={16} rx={2} />
        <Rect x={53} y={24} width={6} height={16} rx={2} />
      </G>
    </Svg>
  );
}
