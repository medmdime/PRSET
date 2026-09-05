import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { enUS, fr } from 'date-fns/locale';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import {
  Circle,
  DashPathEffect,
  LinearGradient,
  Path,
  Skia,
  Text as SkiaText,
  useFont,
  vec,
} from '@shopify/react-native-skia';
import Animated, { useDerivedValue, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import {
  AnimatedPath,
  CartesianChart,
  Line as ChartLine,
  Scatter,
  useAreaPath,
  useChartPressState,
  type ChartBounds,
  type PointsArray,
} from 'victory-native';

import InterRegular from '@/assets/fonts/Inter-Regular.ttf';
import { Text } from '@/components/ui/Text';
import { CHART_LABEL_MIN_GAP, chartLayout, pickLabelIndexes } from '@/domain/charts';
import { useLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { withAlpha } from '@/theme/tokens';

import { dedupeLabels, lineYDomain, movingAverage } from './adapters';
import { Tooltip, useChartTooltip, type PressCursorState } from './Tooltip';

export interface LinePoint {
  t: number;
  v: number;
  id?: string;
}

export interface LineChartProps<T extends LinePoint = LinePoint> {
  data: T[];
  /** Unit appended to raw values when no `formatValue` is given. */
  unit?: string;
  formatValue?: (v: number) => string;
  /** Fired only when the user taps the workout link in the tooltip (spec 05.2 §Charts). */
  onSelect?: (point: T) => void;
  /** Label of the tooltip workout link; the link renders only when both this and `onSelect` are set. */
  seeWorkoutLabel?: string;
  height?: number;
  /** Dashed goal line at this y value. */
  goal?: number;
  /** Second faint series for raw points, solid line = MA7 (spec 06.3 §8). */
  showMovingAverage?: boolean;
  /** Mini sparkline: no axes, grid, cursor or tooltip (body home, T-060). */
  sparkline?: boolean;
  /** Override the OS reduced-motion setting (dev preview toggle). */
  reducedMotion?: boolean;
}

const ANIM = { type: 'spring', dampingRatio: 1, duration: 400 } as const;
type Anim = typeof ANIM;

function AreaGradient({ points, chartBounds, color, animate }: { points: PointsArray; chartBounds: ChartBounds; color: string; animate?: Anim }) {
  const { path } = useAreaPath(points, chartBounds.bottom, { curveType: 'natural' });
  const gradient = (
    <LinearGradient start={vec(0, chartBounds.top)} end={vec(0, chartBounds.bottom)} colors={[withAlpha(color, 0.12), 'transparent']} />
  );
  if (animate) {
    return (
      <AnimatedPath path={path} animate={animate} style="fill">
        {gradient}
      </AnimatedPath>
    );
  }
  return (
    <Path path={path} style="fill">
      {gradient}
    </Path>
  );
}

function GoalLine({ y, dataTop, left, right, top, color, font, label }: { y: number; dataTop: number; left: number; right: number; top: number; color: string; font: ReturnType<typeof useFont>; label: string }) {
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.moveTo(left, y);
    b.lineTo(right, y);
    return b.build();
  }, [left, right, y]);
  const width = font ? font.measureText(label).width : 0;
  // The pill sits above the tallest point (K-012) and is clamped so it stays
  // inside the canvas (I-012).
  const x = font ? Math.max(left + 2, right - width - 6) : right;
  const anchorY = Math.min(y, dataTop);
  const pillY = Math.max(top, anchorY - 8 - (font ? font.getSize() + 4 : 0) - 2);
  return (
    <>
      <Path path={path} style="stroke" strokeWidth={1.5} strokeCap="round" color={color}>
        <DashPathEffect intervals={[4, 4]} />
      </Path>
      {font ? <SkiaText x={x} y={pillY + font.getSize() + 6} text={label} font={font} color={color} /> : null}
    </>
  );
}

function ChartCursor({ state, bounds, color, guideColor }: { state: PressCursorState; bounds: SharedValue<ChartBounds>; color: string; guideColor: string }) {
  const x = useDerivedValue(() => state.x.position.get());
  const dotY = useDerivedValue(() => state.y.v.position.get());
  const opacity = useDerivedValue(() => (state.isActive.get() ? 1 : 0));
  const guide = useDerivedValue(() => {
    const b = bounds.get();
    const builder = Skia.PathBuilder.Make();
    builder.moveTo(x.get(), b.top);
    builder.lineTo(x.get(), b.bottom);
    return builder.build();
  });
  return (
    <>
      <Path path={guide} style="stroke" strokeWidth={1} color={guideColor} opacity={opacity}>
        <DashPathEffect intervals={[3, 3]} />
      </Path>
      <Circle cx={x} cy={dotY} r={6} color={color} opacity={opacity} />
    </>
  );
}

/** 2.5-pt rounded line with a 12 % → 0 gradient, press cursor and tooltip (spec 11.9). */
export function LineChart<T extends LinePoint = LinePoint>({ data, unit, formatValue, onSelect, seeWorkoutLabel, height = 180, goal, showMovingAverage = false, sparkline = false, reducedMotion }: LineChartProps<T>) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const reducedOS = useReducedMotion();
  const reduced = reducedMotion ?? reducedOS;
  const axisFont = useFont(InterRegular, 11);
  const { state, isActive } = useChartPressState({ x: 0, y: { v: 0, raw: 0 } });
  const animate = reduced ? undefined : ANIM;
  const locale = useLocale() === 'en' ? enUS : fr;
  const tooltip = useChartTooltip<T>(state, data);

  const rows = useMemo(() => {
    if (!showMovingAverage) return data.map((p) => ({ t: p.t, v: p.v, raw: p.v }));
    const ma = movingAverage(data, 7);
    const maByT = new Map<number, number>(ma.map((m) => [m.t, m.v]));
    return data.map((p) => ({ t: p.t, v: maByT.get(p.t) ?? 0, raw: p.v }));
  }, [data, showMovingAverage]);
  const yKeys: ('v' | 'raw')[] = ['v', 'raw'];

  // Data-driven y-domain (G-069): the visible series scaled to [min − pad, max + pad]
  // so body-weight curves never flatten against a zero baseline. Bar charts keep zero.
  const domain = useMemo(() => {
    const visible = rows.flatMap((r) => [r.v, r.raw]);
    return { y: lineYDomain(visible, goal) } as const;
  }, [rows, goal]);

  // I-012: the chart sizes from its own container, never from the window.
  // Initial width 0 → render nothing until measured so the first frame never
  // draws a wrong-width canvas.
  const [containerWidth, setContainerWidth] = useState(0);
  const onContainerLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  }, []);
  // K-012: at most one x label per 56 pt (first, last, evenly spaced) so
  // labels never overlap on a 393-pt phone.
  const tickValues = useMemo(
    () =>
      pickLabelIndexes(data.length, containerWidth, CHART_LABEL_MIN_GAP)
        .map((i) => data[i]?.t)
        .filter((v): v is number => v !== undefined),
    [data, containerWidth],
  );
  // Consecutive identical month labels ("août août sept.") are de-duplicated:
  // first of a run kept, repeats blanked (F-011 §3).
  const tickLabels = useMemo(
    () => dedupeLabels(tickValues, (v) => format(new Date(v), 'MMM', { locale })),
    [tickValues, locale],
  );
  const tickLabelByValue = useMemo(
    () => new Map<number, string>(tickValues.map((v, i) => [v, tickLabels[i] ?? ''])),
    [tickValues, tickLabels],
  );
  const formatTick = useCallback((value: number) => tickLabelByValue.get(value) ?? '', [tickLabelByValue]);

  const valueLabel = useCallback(
    (v: number) => (formatValue ? formatValue(v) : unit ? `${v} ${unit}` : String(v)),
    [formatValue, unit],
  );
  const dateLabel = useCallback(
    (time: number) => {
      const isToday = new Date(time).toDateString() === new Date().toDateString();
      return `${isToday ? `${t('charts.today')} ` : ''}${format(new Date(time), 'd MMM', { locale })}`;
    },
    [locale, t],
  );
  // Tallest rendered value so the goal pill can sit above it (K-012).
  const maxV = useMemo(() => rows.reduce((m, r) => Math.max(m, r.v, r.raw), 0), [rows]);

  if (sparkline) {
    return (
      <View style={{ height }} onLayout={onContainerLayout}>
        {containerWidth > 0 ? (
        <CartesianChart
          data={rows}
          xKey="t"
          yKeys={yKeys}
          domainPadding={{ left: 4, right: 4, top: 4, bottom: 4 }}
          domain={domain}
        >
          {({ points }) => (
            <>
              <ChartLine points={points.v} curveType="natural" strokeWidth={2} strokeCap="round" strokeJoin="round" color={c.t1} animate={animate} />
              {showMovingAverage ? <Scatter points={points.raw} radius={3} color={withAlpha(c.t4, 0.4)} animate={animate} /> : null}
            </>
          )}
        </CartesianChart>
        ) : null}
      </View>
    );
  }

  // I-012: the right domain padding reserves at least half an x-axis label so
  // the last point / label stays inside the card.
  const rightInset = chartLayout(containerWidth, data.length).rightInset;

  return (
    <View style={styles.wrap} onLayout={onContainerLayout}>
      <View style={{ height }}>
        {containerWidth > 0 ? (
        <CartesianChart
          data={rows}
          xKey="t"
          yKeys={yKeys}
          domainPadding={{ left: 24, right: Math.max(24, rightInset), top: 16, bottom: 16 }}
          chartPressState={state}
          onChartBoundsChange={(b) => tooltip.bounds.set(b)}
          xAxis={{
            font: axisFont,
            tickCount: Math.max(1, tickValues.length),
            tickValues,
            formatXLabel: formatTick,
            labelColor: c.t4,
            labelOffset: 4,
            lineWidth: 0,
          }}
          yAxis={[{ font: null, tickCount: 3, lineColor: c.line, lineWidth: StyleSheet.hairlineWidth }]}
          domain={domain}
        >
          {({ points, chartBounds, yScale }) => (
            <>
              {goal != null ? <GoalLine y={yScale(goal)} dataTop={yScale(maxV)} left={chartBounds.left} right={chartBounds.right} top={chartBounds.top} color={c.t3} font={axisFont} label={t('charts.goal', { value: valueLabel(goal) })} /> : null}
              <AreaGradient points={points.v} chartBounds={chartBounds} color={c.t1} animate={animate} />
              <ChartLine points={points.v} curveType="natural" strokeWidth={2.5} strokeCap="round" strokeJoin="round" color={c.t1} animate={animate} />
              {showMovingAverage ? <Scatter points={points.raw} radius={3} color={withAlpha(c.t4, 0.4)} animate={animate} /> : null}
              <ChartCursor state={state} bounds={tooltip.bounds} color={c.t1} guideColor={withAlpha(c.t2, 0.6)} />
            </>
          )}
        </CartesianChart>
        ) : null}
        {isActive && tooltip.active ? (
          <Animated.View pointerEvents="box-none" onLayout={tooltip.onTooltipLayout} style={[styles.tooltip, tooltip.style]}>
            <Tooltip
              action={
                seeWorkoutLabel && onSelect
                  ? { label: seeWorkoutLabel, onPress: () => (tooltip.active ? onSelect(tooltip.active) : undefined) }
                  : undefined
              }
            >
              <Text variant="num" tabular>
                {valueLabel(tooltip.active.v)}
              </Text>
              <Text variant="caption" tone="t3">
                {dateLabel(tooltip.active.t)}
              </Text>
            </Tooltip>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  tooltip: { position: 'absolute', top: 0, left: 0 },
});