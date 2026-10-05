import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { Muscle } from '@/domain/enums';
import type { HeatLevel } from '@/domain/muscle-load';
import { OUTLINE, PRIMARY_LEVEL, REGIONS, SECONDARY_LEVEL, VIEWBOX, VIEWBOX_WIDTH, regionLevel } from './regions';
import type { View as SilhouetteView } from './regions';

interface Props {
  primary?: Muscle[];
  secondary?: Muscle[];
  heat?: Partial<Record<Muscle, HeatLevel>>;
  views?: SilhouetteView[];
  width?: number;
  onPressRegion?: (m: Muscle) => void;
  accessibilityLabel?: string;
  /** Shows what the reds mean under the drawing. Off by default (small silhouettes). */
  legend?: boolean;
}

/**
 * Width of the line between two muscles, in screen points: it follows the size
 * of the drawing (a small silhouette gets a finer line) within these bounds.
 * The drawing is scaled, so the width is then converted to its units.
 */
const MUSCLE_LINE_MIN_PT = 0.4;
const MUSCLE_LINE_MAX_PT = 1;
const MUSCLE_LINE_FULL_AT = 140;
/** The outline of the body is this much heavier than a muscle line. */
const OUTLINE_RATIO = 1.6;

/**
 * The anatomical silhouette (spec 05.2a, 11.9): a grey body, front and back,
 * with every muscle drawn — a shade lighter than the body and separated by a
 * visible line — and the muscles worked filled in red. With `heat`, the red
 * follows the level of each muscle (1 to 4); with `primary` / `secondary`,
 * primary muscles take the strongest red and secondary ones a lighter one.
 */
export function Silhouette({ primary = [], secondary = [], heat, views = ['front', 'back'], width = 200, onPressRegion, accessibilityLabel, legend = false }: Props) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const gap = space.md;
  const viewWidth = views.length === 2 ? (width - gap) / 2 : width;
  // The body map is 724 units wide: one screen point is this many of its units.
  const unitsPerPoint = VIEWBOX_WIDTH / Math.max(1, viewWidth);
  const linePt = Math.min(MUSCLE_LINE_MAX_PT, Math.max(MUSCLE_LINE_MIN_PT, viewWidth / MUSCLE_LINE_FULL_AT));
  const reds = [c.heat1, c.heat2, c.heat3, c.heat4];
  const shown = { primary, secondary, heat };
  return (
    <View style={{ gap: space.sm }} accessibilityLabel={accessibilityLabel}>
      <View style={{ flexDirection: 'row', gap }}>
        {views.map((view) => (
          <Svg key={view} width={viewWidth} height={viewWidth * 2} viewBox={VIEWBOX[view]}>
            <Path d={OUTLINE[view]} fill={c.body} stroke={c.muscleLine} strokeWidth={linePt * OUTLINE_RATIO * unitsPerPoint} strokeLinejoin="round" />
            {REGIONS.filter((r) => r.view === view).map((r) => {
              const level = regionLevel(r.muscle, shown);
              return (
                <Path
                  key={r.id}
                  d={r.d}
                  fill={level > 0 ? reds[level - 1] : c.muscle}
                  stroke={c.muscleLine}
                  strokeWidth={linePt * unitsPerPoint}
                  strokeLinejoin="round"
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
      {legend ? (
        heat ? (
          <View style={styles.legend}>
            <Text variant="micro" tone="t3">
              {t('silhouette.less')}
            </Text>
            <View style={styles.scale}>
              {reds.map((color) => (
                <View key={color} style={[styles.swatch, { backgroundColor: color }]} />
              ))}
            </View>
            <Text variant="micro" tone="t3">
              {t('silhouette.more')}
            </Text>
          </View>
        ) : (
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: reds[PRIMARY_LEVEL - 1] }]} />
              <Text variant="micro" tone="t3">
                {t('silhouette.primary')}
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: reds[SECONDARY_LEVEL - 1] }]} />
              <Text variant="micro" tone="t3">
                {t('silhouette.secondary')}
              </Text>
            </View>
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  captions: { flexDirection: 'row', justifyContent: 'space-around' },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  scale: { flexDirection: 'row', gap: space.xxs },
  swatch: { width: 12, height: 12, borderRadius: radius.xs },
});
