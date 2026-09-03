import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, Line, Path, Pattern } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { Muscle } from '@/domain/enums';
import { HEAT_OPACITY, OUTLINE, REGIONS, VIEWBOX } from './regions';
import type { View as SilhouetteView } from './regions';

interface Props {
  primary?: Muscle[];
  secondary?: Muscle[];
  heat?: Partial<Record<Muscle, 0 | 1 | 2 | 3 | 4>>;
  views?: SilhouetteView[];
  width?: number;
  onPressRegion?: (m: Muscle) => void;
  accessibilityLabel?: string;
}

export function Silhouette({ primary = [], secondary = [], heat, views = ['front', 'back'], width = 200, onPressRegion, accessibilityLabel }: Props) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const gap = space.md;
  const viewWidth = views.length === 2 ? (width - gap) / 2 : width;
  const isHeat = heat != null;
  const corpsEntier = !isHeat && (primary.includes('corps_entier') || secondary.includes('corps_entier'));
  return (
    <View style={{ gap }} accessibilityLabel={accessibilityLabel}>
      <View style={{ flexDirection: 'row', gap }}>
        {views.map((view) => (
          <Svg key={view} width={viewWidth} height={viewWidth * 2} viewBox={VIEWBOX[view]}>
            <Defs>
              <Pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(45)">
                <Line x1={0} y1={0} x2={0} y2={6} stroke={c.t1} strokeOpacity={0.5} strokeWidth={1} />
              </Pattern>
            </Defs>
            <Path d={OUTLINE[view]} fill={c.s1} stroke={c.line} strokeWidth={1.5} />
            {REGIONS.filter((r) => r.view === view).map((r) => {
              let fill = 'transparent';
              let opacity = 1;
              if (isHeat) {
                const level = heat[r.muscle] ?? 0;
                if (level > 0) {
                  fill = c.t1;
                  opacity = HEAT_OPACITY[level] ?? 0;
                }
              } else if (primary.includes(r.muscle)) {
                fill = c.t1;
                opacity = 0.9;
              } else if (secondary.includes(r.muscle)) {
                fill = 'url(#hatch)';
              } else if (corpsEntier) {
                fill = c.t1;
                opacity = 0.3;
              }
              return (
                <Path
                  key={r.id}
                  d={r.d}
                  fill={fill}
                  fillOpacity={opacity}
                  stroke={c.line}
                  strokeWidth={0.5}
                  onPress={onPressRegion ? () => onPressRegion(r.muscle) : undefined}
                />
              );
            })}
          </Svg>
        ))}
      </View>
      <View style={styles.captions}>
        {views.map((v) => (
          <Text key={v} variant="micro" tone="t3" style={{ width: viewWidth, textAlign: 'center' }}>
            {t(v === 'front' ? 'silhouette.front' : 'silhouette.back')}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  captions: { flexDirection: 'row', justifyContent: 'space-around' },
});