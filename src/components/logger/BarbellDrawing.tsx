import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { groupPlates } from '@/domain/plates';
import { BAR_COLLAR, BAR_HIGHLIGHT, BAR_SHADE, BAR_STEEL, PLATES } from '@/theme/tokens';

const PLATE_DIMS: Record<number, { w: number; h: number }> = {
  25: { w: 22, h: 64 },
  20: { w: 20, h: 64 },
  15: { w: 18, h: 64 },
  10: { w: 16, h: 64 },
  5: { w: 12, h: 48 },
  2.5: { w: 10, h: 40 },
  1.25: { w: 8, h: 32 },
};

function hexFor(kg: number): string {
  return PLATES.find((p) => p.kg === kg)?.hex ?? BAR_STEEL;
}

export function BarbellDrawing({ perSide, barKg, width = 358 }: { perSide: number[]; barKg: number; width?: number }) {
  const { t } = useTranslation();
  const height = 96;
  const centerY = height / 2;
  const barHeight = 12;
  const sleeveHeight = 16;
  const collarW = 8;
  const barLen = width - 40;
  const sleeveLen = 120;
  const leftSleeveX = 20;
  const rightSleeveX = width - 20 - sleeveLen;
  const barX = leftSleeveX + sleeveLen / 2 - barLen / 2;
  const perSideLabel = groupPlates(perSide)
    .map((g) => t('plates.perSideList', { count: g.count, kg: g.kg }))
    .join(' · ');
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('plates.drawingA11y', { perSide: perSideLabel })}
      style={{ width, height, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={BAR_HIGHLIGHT} />
            <Stop offset="1" stopColor={BAR_STEEL} />
          </LinearGradient>
        </Defs>
        <Rect x={barX} y={centerY - barHeight / 2} width={barLen} height={barHeight} rx={4} fill="url(#steel)" />
        <Rect x={leftSleeveX} y={centerY - sleeveHeight / 2} width={sleeveLen} height={sleeveHeight} rx={2} fill={BAR_STEEL} />
        <Rect x={rightSleeveX} y={centerY - sleeveHeight / 2} width={sleeveLen} height={sleeveHeight} rx={2} fill={BAR_STEEL} />
        <Rect x={leftSleeveX + sleeveLen - collarW} y={centerY - 20} width={collarW} height={40} rx={2} fill={BAR_COLLAR} />
        <Rect x={rightSleeveX} y={centerY - 20} width={collarW} height={40} rx={2} fill={BAR_COLLAR} />
        {perSide.map((kg, i) => {
          const dim = PLATE_DIMS[kg] ?? { w: 10, h: 40 };
          const xLeft = leftSleeveX + 10 + i * (dim.w + 2);
          const xRight = rightSleeveX + sleeveLen - 10 - (i + 1) * (dim.w + 2);
          const stroke = kg === 5 ? BAR_STEEL : BAR_SHADE;
          return (
            <React.Fragment key={`${kg}-${i}`}>
              <Rect x={xLeft} y={centerY - dim.h / 2} width={dim.w} height={dim.h} rx={2} fill={hexFor(kg)} stroke={stroke} strokeWidth={0.5} />
              <Rect x={xRight} y={centerY - dim.h / 2} width={dim.w} height={dim.h} rx={2} fill={hexFor(kg)} stroke={stroke} strokeWidth={0.5} />
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
