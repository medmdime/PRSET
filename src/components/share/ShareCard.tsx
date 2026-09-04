// Share-image card (spec 03 §3.12, ticket T-023).
// The same component renders the on-screen preview and the full-resolution
// export view captured by react-native-view-shot. Always dark (DARK palette),
// regardless of the app theme.

import React from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';
import { Image } from 'expo-image';

import { DARK, GLOW, fonts, radius } from '@/theme/tokens';

import { Wordmark } from '@/components/brand/Wordmark';

import { SHARE_W, type ShareBlock, type ShareData, type ShareLayout } from '@/share/template';

export interface ShareCardProps {
  layout: ShareLayout;
  data: ShareData;
  photoUri: string | null;
  /** Render width in pt (preview ~270/300, export 1080). */
  width: number;
  /** "+ n autres" line (routines.share.more). */
  overflowLabel: (count: number) => string;
  /** Discreet caption next to the wordmark (workout.share.watermark). */
  watermark: string;
}

function scaled(size: number, s: number): number {
  return Math.max(1, Math.round(size * s));
}

function BlockText({ children, fontSize, s, color, bold, spacing }: { children: React.ReactNode; fontSize: number; s: number; color: string; bold?: boolean; spacing?: number }) {
  return (
    <RNText
      numberOfLines={1}
      ellipsizeMode="tail"
      style={{
        fontFamily: bold ? fonts.sansBold : fonts.sansSemiBold,
        fontSize: scaled(fontSize, s),
        lineHeight: scaled(fontSize * 1.25, s),
        letterSpacing: spacing != null ? scaled(spacing, s) : 0,
        color,
        fontVariant: ['tabular-nums'],
      }}
    >
      {children}
    </RNText>
  );
}

function renderBlock(block: ShareBlock, data: ShareData, s: number, overflowLabel: (count: number) => string, watermark: string) {
  const style = { left: block.x * s, top: block.y * s, width: block.w * s, height: block.h * s };
  switch (block.kind) {
    case 'title':
      return (
        <View key={block.kind} style={[styles.abs, style]}>
          {block.lines.map((line, i) => (
            <RNText
              key={i}
              numberOfLines={1}
              style={{ fontFamily: fonts.sansBold, fontSize: scaled(block.fontSize, s), lineHeight: scaled(100, s), color: DARK.t1 }}
            >
              {line}
            </RNText>
          ))}
        </View>
      );
    case 'stats':
      return (
        <View key={block.kind} style={[styles.abs, style, styles.row]}>
          {block.lines.map((chip, i) => (
            <View
              key={i}
              style={{
                backgroundColor: DARK.s2,
                borderColor: DARK.line,
                borderWidth: StyleSheet.hairlineWidth,
                borderRadius: scaled(radius.pill, s),
                paddingHorizontal: scaled(36, s),
                paddingVertical: scaled(24, s),
              }}
            >
              <BlockText fontSize={block.fontSize} s={s} color={DARK.t1} bold>
                {chip}
              </BlockText>
            </View>
          ))}
        </View>
      );
    case 'records':
      return (
        <View key={block.kind} style={[styles.abs, style]}>
          {data.records.slice(0, block.count).map((r, i) => (
            <View key={i} style={[styles.row, { height: scaled(116, s), marginBottom: i + 1 < block.count ? scaled(16, s) : 0 }]}>
              <View
                style={{
                  width: scaled(72, s),
                  height: scaled(72, s),
                  borderRadius: scaled(36, s),
                  backgroundColor: DARK.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <RNText style={{ fontSize: scaled(40, s) }}>🏆</RNText>
              </View>
              <View style={{ flex: 1 }}>
                <BlockText fontSize={block.fontSize} s={s} color={DARK.t1} bold>
                  {r.exerciseName}
                </BlockText>
                <BlockText fontSize={40} s={s} color={DARK.t2}>
                  {r.label}
                </BlockText>
              </View>
            </View>
          ))}
        </View>
      );
    case 'exercises':
      return (
        <View key={block.kind} style={[styles.abs, style]}>
          {data.exercises.slice(0, block.count).map((e, i) => (
            <View key={i} style={[styles.rowBetween, { height: scaled(96, s) }]}>
              <View style={{ flex: 1, marginRight: scaled(24, s) }}>
                <BlockText fontSize={44} s={s} color={DARK.t1} bold>
                  {e.name}
                </BlockText>
              </View>
              <BlockText fontSize={40} s={s} color={DARK.t3}>
                {e.detail}
              </BlockText>
            </View>
          ))}
          {block.overflowCount > 0 ? (
            <View style={{ height: scaled(88, s), justifyContent: 'center' }}>
              <BlockText fontSize={40} s={s} color={DARK.t3}>
                {overflowLabel(block.overflowCount)}
              </BlockText>
            </View>
          ) : null}
        </View>
      );
    case 'wordmark':
      return (
        <View key={block.kind} style={[styles.abs, style, styles.center, styles.row]} accessibilityLabel={watermark}>
          <Wordmark size={scaled(block.fontSize, s)} color={DARK.t1} />
          <RNText style={{ fontFamily: fonts.sansSemiBold, fontSize: scaled(block.fontSize, s), color: DARK.t3 }}>
            {`·  ${watermark}`}
          </RNText>
        </View>
      );
  }
}

export const ShareCard = React.forwardRef<View, ShareCardProps>(function ShareCard({ layout, data, photoUri, width, overflowLabel, watermark }, ref) {
  const s = width / SHARE_W;
  const height = layout.height * s;
  return (
    <View ref={ref} style={{ width, height, backgroundColor: DARK.bg, overflow: 'hidden' }}>
      {layout.background === 'gradient' ? (
        <>
          <View style={{ position: 'absolute', top: -height * 0.25, left: -width * 0.2, right: -width * 0.2, height: height * 0.6, backgroundColor: GLOW.pink, opacity: 0.5, borderBottomLeftRadius: 999, borderBottomRightRadius: 999 }} />
          <View style={{ position: 'absolute', top: height * 0.05, left: width * 0.1, right: width * 0.1, height: height * 0.18, backgroundColor: GLOW.periwinkle, opacity: 0.35, borderRadius: radius.pill }} />
        </>
      ) : null}
      {layout.background === 'photo' && photoUri ? (
        <>
          <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: DARK.bg, opacity: 0.4 }]} />
        </>
      ) : null}
      {layout.blocks.map((b) => renderBlock(b, data, s, overflowLabel, watermark))}
    </View>
  );
});

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
