import * as React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export type IconProps = { size?: number; color?: string; strokeWidth?: number };

function useIconColor(passed?: string): string {
  const { c } = useTheme();
  return passed ?? c.t1;
}

export function IconClose({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Line x1="6" y1="6" x2="18" y2="18" />
      <Line x1="18" y1="6" x2="6" y2="18" />
    </Svg>
  );
}
export function IconCheck({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="5 13 9 17 19 7" />
    </Svg>
  );
}
export function IconChevronDown({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Polyline points="6 9 12 15 18 9" />
    </Svg>
  );
}
export function IconChevronRight({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Polyline points="9 6 15 12 9 18" />
    </Svg>
  );
}
export function IconPlus({ size = 24, color, strokeWidth = 1.8 }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={strokeWidth} fill="none" strokeLinecap="round">
      <Line x1="12" y1="5" x2="12" y2="19" />
      <Line x1="5" y1="12" x2="19" y2="12" />
    </Svg>
  );
}
export function IconMinus({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Line x1="5" y1="12" x2="19" y2="12" />
    </Svg>
  );
}
export function IconMoreHorizontal({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Circle cx="12" cy="12" r="1" fill={stroke} stroke="none" />
      <Circle cx="6" cy="12" r="1" fill={stroke} stroke="none" />
      <Circle cx="18" cy="12" r="1" fill={stroke} stroke="none" />
    </Svg>
  );
}
export function IconTrash({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="3 6 5 6 21 6" />
      <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </Svg>
  );
}
export function IconSearch({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Circle cx="11" cy="11" r="7" />
      <Line x1="16.5" y1="16.5" x2="21" y2="21" />
    </Svg>
  );
}
export function IconCircle({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Circle cx="12" cy="12" r="8" />
    </Svg>
  );
}
export function IconChevronUp({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Polyline points="6 15 12 9 18 15" />
    </Svg>
  );
}
export function IconBackspace({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 6H8l-5 6 5 6h13a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1z" />
      <Line x1="12" y1="9" x2="18" y2="15" />
      <Line x1="18" y1="9" x2="12" y2="15" />
    </Svg>
  );
}
export function IconTimer({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Line x1="9" y1="2" x2="15" y2="2" />
      <Line x1="12" y1="2" x2="12" y2="7" />
      <Circle cx="12" cy="14" r="7" />
      <Polyline points="12 14 15 16" />
    </Svg>
  );
}
export function IconFlame({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2c1 4-4 6-4 11a4.5 4.5 0 0 0 9 0c0-2-1-3-1-3s3 1 3 5a7 7 0 0 1-14 0C5 8 12 7 12 2z" />
    </Svg>
  );
}
export function IconDumbbell({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Line x1="7" y1="7" x2="7" y2="17" />
      <Line x1="17" y1="7" x2="17" y2="17" />
      <Line x1="4" y1="9" x2="4" y2="15" />
      <Line x1="20" y1="9" x2="20" y2="15" />
      <Line x1="7" y1="12" x2="17" y2="12" />
    </Svg>
  );
}
export function IconRepeat({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="17 1 21 5 17 9" />
      <Path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <Polyline points="7 23 3 19 7 15" />
      <Path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </Svg>
  );
}
export function IconCalculator({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Rect x="5" y="2" width="14" height="20" rx="2" />
      <Line x1="8" y1="6" x2="16" y2="6" />
      <Line x1="8" y1="11" x2="8.5" y2="11" />
      <Line x1="12" y1="11" x2="12.5" y2="11" />
      <Line x1="16" y1="11" x2="16.5" y2="11" />
      <Line x1="8" y1="15" x2="8.5" y2="15" />
      <Line x1="12" y1="15" x2="12.5" y2="15" />
      <Line x1="16" y1="15" x2="16.5" y2="15" />
    </Svg>
  );
}
export function IconCamera({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 7h3l2-2h6l2 2h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
      <Circle cx="12" cy="13" r="3.5" />
    </Svg>
  );
}
export function IconCloud({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
    </Svg>
  );
}
export function IconShare({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Circle cx="18" cy="5" r="2.5" />
      <Circle cx="6" cy="12" r="2.5" />
      <Circle cx="18" cy="19" r="2.5" />
      <Line x1="8.2" y1="10.8" x2="15.7" y2="6.4" />
      <Line x1="8.2" y1="13.2" x2="15.7" y2="17.6" />
    </Svg>
  );
}
export function IconFolder({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Svg>
  );
}
export function IconCalendar({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Rect x="3" y="5" width="18" height="16" rx="2" />
      <Line x1="8" y1="3" x2="8" y2="7" />
      <Line x1="16" y1="3" x2="16" y2="7" />
      <Line x1="3" y1="10" x2="21" y2="10" />
    </Svg>
  );
}
export function IconRuler({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 17 17 3l4 4L7 21z" />
      <Line x1="8" y1="12" x2="10" y2="14" />
      <Line x1="11" y1="9" x2="13" y2="11" />
      <Line x1="14" y1="6" x2="16" y2="8" />
    </Svg>
  );
}
export function IconTrophy({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <Path d="M7 5H4a1 1 0 0 0-1 1c0 2.5 2 4 4 4" />
      <Path d="M17 5h3a1 1 0 0 1 1 1c0 2.5-2 4-4 4" />
      <Line x1="12" y1="14" x2="12" y2="17" />
      <Line x1="8" y1="20" x2="16" y2="20" />
    </Svg>
  );
}
export function IconDragHandle({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <Circle cx="9" cy="6" r="1" fill={stroke} stroke="none" />
      <Circle cx="9" cy="12" r="1" fill={stroke} stroke="none" />
      <Circle cx="9" cy="18" r="1" fill={stroke} stroke="none" />
      <Circle cx="15" cy="6" r="1" fill={stroke} stroke="none" />
      <Circle cx="15" cy="12" r="1" fill={stroke} stroke="none" />
      <Circle cx="15" cy="18" r="1" fill={stroke} stroke="none" />
    </Svg>
  );
}
export function IconChevronLeft({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="15 6 9 12 15 18" />
    </Svg>
  );
}
export function IconBell({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <Path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </Svg>
  );
}
export function IconSettings({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="3" />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  );
}
export function IconEye({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <Circle cx="12" cy="12" r="3" />
    </Svg>
  );
}
export function IconEyeOff({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94" />
      <Path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19" />
      <Path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <Line x1="2" y1="2" x2="22" y2="22" />
    </Svg>
  );
}
export function IconPlay({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 4l14 8-14 8z" />
    </Svg>
  );
}
export function IconExternalLink({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <Polyline points="15 3 21 3 21 9" />
      <Line x1="10" y1="14" x2="21" y2="3" />
    </Svg>
  );
}
export function IconInfo({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="9" />
      <Line x1="12" y1="16" x2="12" y2="12" />
      <Line x1="12" y1="8" x2="12.01" y2="8" />
    </Svg>
  );
}
export function IconStar({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
    </Svg>
  );
}
export function IconPhone({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
    </Svg>
  );
}
export function IconFileText({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <Polyline points="14 2 14 8 20 8" />
      <Line x1="9" y1="13" x2="15" y2="13" />
      <Line x1="9" y1="17" x2="15" y2="17" />
    </Svg>
  );
}
export function IconHeart({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" />
    </Svg>
  );
}
export function IconLock({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Rect x="4" y="11" width="16" height="10" rx="2" />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  );
}
export function IconArrowUp({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Line x1="12" y1="19" x2="12" y2="5" />
      <Polyline points="5 12 12 5 19 12" />
    </Svg>
  );
}
export function IconArrowDown({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Line x1="12" y1="5" x2="12" y2="19" />
      <Polyline points="19 12 12 19 5 12" />
    </Svg>
  );
}
