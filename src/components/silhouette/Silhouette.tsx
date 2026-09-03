import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import type { Muscle } from '@/domain/enums';
import { HEAT_OPACITY, OUTLINE, REGIONS } from './regions';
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
  const gap = space.md;
  const viewWidth = views.length === 2 ? (width - gap) / 2 : width;
  return (
    <View style={{ gap }} accessibilityLabel={accessibilityLabel}>
      <View style={{ flexDirection: 'row', gap }}>
        {views.map((view) => (
          <Svg key={view} width={viewWidth} height={viewWidth * 2} viewBox="0 0 200 400">
            <Defs>
              <Pattern id="hatch" patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(45)">
                <Line x1={0} y1={0} x2={0} y2={6} stroke={c.t1} strokeOpacity={0.5} strokeWidth={1} />
              </Pattern>
            </Defs>
            <Path d={OUTLINE[view]} fill={c.s1} stroke={c.line} strokeWidth={1.5} />
            {REGIONS.filter((r) => r.view === view).map((r) => {
              const isHeat = heat != null;
              const heatLevel = isHeat ? (heat[r.muscle] ?? 0) : 0;
              const isPrimary = !isHeat && primary.includes(r.muscle);
              const isSecondary = !isHeat && secondary.includes(r.muscle);
              let fill = 'transparent';
              let opacity = 1;
              if (isHeat && heatLevel > 0) {
                fill = c.t1;
                opacity = HEAT_OPACITY[heatLevel] ?? 0;
              } else if (isPrimary) {
                fill = c.t1;
                opacity = 0.9;
              } else if (isSecondary) {
                fill = 'url(#hatch)';
              }
              return <Path key={r.id} d={r.d} fill={fill} fillOpacity={opacity} stroke={c.line} strokeWidth={0.5} onPress={onPressRegion ? () => onPressRegion(r.muscle) : undefined} />;
            })}
          </Svg>
        ))}
      </View>
      <View style={styles.captions}>
        {views.map((v) => (
          <Text key={v} variant="micro" tone="t3" style={{ width: viewWidth, textAlign: 'center' }}>
            {v === 'front' ? 'avant' : 'arrière'}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  captions: { flexDirection: 'row', justifyContent: 'space-around' },
});
