import * as React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export type IconProps = { size?: number; color?: string };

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
export function IconPlus({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round">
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
export function IconLock({ size = 24, color }: IconProps) {
  const stroke = useIconColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" stroke={stroke} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Rect x="5" y="11" width="14" height="10" rx="2" />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}
