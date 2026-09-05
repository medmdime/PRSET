import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Circle, DashPathEffect, Path, RoundedRect, Skia, Text as SkiaText, useFont } from '@shopify/react-native-skia';
import Animated, { useDerivedValue, useReducedMotion } from 'react-native-reanimated';
import { Bar, CartesianChart, useChartPressState } from 'victory-native';

import InterRegular from '@/assets/fonts/Inter-Regular.ttf';
import { Text } from '@/components/ui/Text';
import { CHART_LABEL_MIN_GAP, chartLayout, pickLabelIndexes } from '@/domain/charts';
import { useTheme } from '@/theme/ThemeProvider';

import { Tooltip, useChartTooltip, type PressCursorState } from './Tooltip';

export interface BarDatum {
  key: string;
  label: string;
  v: number;
  /** Bar drawn at 35 % opacity (bars below the goal, spec 06.3 §1). */
  dim?: boolean;
  /** Small dot above the bar ("meilleure séance", board 4.2). */
  best?: boolean;
}

export interface BarChartProps<T extends BarDatum = BarDatum> {
  data: T[];
  /** Dotted goal line at this y value with its value label. */
  goal?: number;
  formatValue?: (v: number) => string;
  /** Custom caption for the press tooltip (e.g. sessions/week date line). Defaults to the datum label. */
  tooltipLabel?: (d: T) => string;
  height?: number;
  /** Override the OS reduced-motion setting (dev preview toggle). */
  reducedMotion?: boolean;
  /** Fired only when the user taps the workout link in the tooltip (spec 05.2 §Charts). */
  onSelect?: (datum: T) => void;
  /** Label of the tooltip workout link; the link renders only when both this and `onSelect` are set. */
  seeWorkoutLabel?: string;
}

const ANIM = { type: 'spring', dampingRatio: 1, duration: 400 } as const;
type Anim = typeof ANIM;

function GoalLine({ y, dataTop, left, right, top, color, bg, font, label }: { y: number; dataTop: number; left: number; right: number; top: number; color: string; bg: string; font: ReturnType<typeof useFont>; label: string }) {
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.moveTo(left, y);
    b.lineTo(right, y);
    return b.build();
  }, [left, right, y]);
  const width = font ? font.measureText(label).width : 0;
  // Right-aligned label on a `c.bg` rect (2-pt padding) so it stays legible
  // over bars (F-011 §2). The pill sits above the tallest bar (K-012) and is
  // clamped so it stays inside the canvas (I-012): x never left of `left`,
  // pill never above `top`.
  const PAD = 2;
  const textH = font ? font.getSize() + 4 : 0;
  const x = Math.max(left + PAD, right - width - 6);
  const anchorY = Math.min(y, dataTop);
  const pillY = Math.max(top, anchorY - 8 - textH - PAD);
  return (
    <>
      <Path path={path} style="stroke" strokeWidth={1.5} strokeCap="round" color={color}>
        <DashPathEffect intervals={[4, 4]} />
      </Path>
      {font ? (
        <>
          <RoundedRect x={x - PAD} y={pillY} width={width + PAD * 2} height={textH + PAD * 2} r={4} color={bg} />
          <SkiaText x={x} y={pillY + textH + PAD} text={label} font={font} color={color} />
        </>
      ) : null}
    </>
  );
}

/** Bars radius 6, width ≤ 60 % of the step, dotted goal line and press tooltip (spec 11.9). */
export function BarChart<T extends BarDatum = BarDatum>({ data, goal, formatValue, tooltipLabel, height = 180, reducedMotion, onSelect, seeWorkoutLabel }: BarChartProps<T>) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const reducedOS = useReducedMotion();
  const reduced = reducedMotion ?? reducedOS;
  const axisFont = useFont(InterRegular, 11);
  const { state, isActive } = useChartPressState({ x: '', y: { v: 0, vdim: 0 } });
  const animate: Anim | undefined = reduced ? undefined : ANIM;
  const tooltip = useChartTooltip<T>(state, data, useYPosOf(state, data));

  const rows = useMemo(() => data.map((d) => ({ key: d.key, v: d.dim ? 0 : d.v, vdim: d.dim ? d.v : 0 })), [data]);
  const yKeys: ('v' | 'vdim')[] = ['v', 'vdim'];

  const maxV = useMemo(() => data.reduce((m, d) => Math.max(m, d.v), 0), [data]);
  const domain = useMemo(() => ({ y: [0, Math.max(maxV, goal ?? 0, 1)] as [number, number] }), [maxV, goal]);

  const labelByKey = useMemo(() => new Map(data.map((d) => [d.key, d.label])), [data]);

  const valueLabel = useCallback((v: number) => (formatValue ? formatValue(v) : String(v)), [formatValue]);

  // I-012: the chart sizes from its own container, never from the window.
  // Initial width 0 → render nothing until measured so the first frame never
  // draws a wrong-width canvas. The right domain padding reserves half an
  // x-axis label so the last bar / label stays inside the card.
  const [containerWidth, setContainerWidth] = useState(0);
  const onContainerLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  }, []);
  const rightInset = chartLayout(containerWidth, data.length).rightInset;
  // K-012: at most one x label per 56 pt (first, last, evenly spaced) so
  // labels never overlap on a 393-pt phone.
  const tickValues = useMemo(
    () => pickLabelIndexes(data.length, containerWidth, CHART_LABEL_MIN_GAP),
    [data.length, containerWidth],
  );
  const formatXLabel = useCallback((key: string) => labelByKey.get(key) ?? String(key), [labelByKey]);

  return (
    <View style={styles.wrap} onLayout={onContainerLayout}>
      <View style={{ height }}>
        {containerWidth > 0 ? (
        <CartesianChart
          data={rows}
          xKey="key"
          yKeys={yKeys}
          domain={domain}
          domainPadding={{ left: 12, right: Math.max(12, rightInset), top: 16, bottom: 16 }}
          chartPressState={state}
          onChartBoundsChange={(b) => tooltip.bounds.set(b)}
          xAxis={{
            font: axisFont,
            tickCount: Math.max(1, tickValues.length),
            tickValues,
            formatXLabel,
            labelColor: c.t4,
            labelOffset: 4,
            lineWidth: 0,
          }}
          yAxis={[{ font: null, tickCount: 3, lineColor: c.line, lineWidth: StyleSheet.hairlineWidth }]}
        >
          {({ points, chartBounds, yScale }) => (
            <>
              {goal != null ? <GoalLine y={yScale(goal)} dataTop={yScale(maxV)} left={chartBounds.left} right={chartBounds.right} top={chartBounds.top} color={c.t2} bg={c.bg} font={axisFont} label={t('charts.goal', { value: valueLabel(goal) })} /> : null}
              <Bar points={points.v} chartBounds={chartBounds} innerPadding={0.4} roundedCorners={{ topLeft: 6, topRight: 6 }} color={c.t1} animate={animate} />
              <Bar points={points.vdim} chartBounds={chartBounds} innerPadding={0.4} roundedCorners={{ topLeft: 6, topRight: 6 }} color={c.t1} opacity={0.35} animate={animate} />
              {data.map((d, i) => {
                const p = points.v[i];
                if (!d.best || !p || p.y == null) return null;
                return <Circle key={d.key} cx={p.x} cy={p.y - 10} r={3} color={c.t1} />;
              })}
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
                {tooltipLabel ? tooltipLabel(tooltip.active) : tooltip.active.label}
              </Text>
            </Tooltip>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

/** Tooltip anchors to the visible bar: dimmed series for dim bars, main series otherwise. */
function useYPosOf(state: PressCursorState, data: BarDatum[]) {
  return useDerivedValue(
    () => {
      const idx = state.matchedIndex.get();
      const d = idx >= 0 && idx < data.length ? data[idx] : undefined;
      return d?.dim ? state.y.vdim.position.get() : state.y.v.position.get();
    },
    [data, state],
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  tooltip: { position: 'absolute', top: 0, left: 0 },
});