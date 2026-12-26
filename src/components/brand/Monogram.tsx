// PRSET mark, flat (spec 11 §11.1): a tilted barbell with a four-point spark
// above its raised end — a new record. The vector form of the app icon; same
// geometry as `assets/brand/monogram-transparent.svg`, on a 64 viewBox — two
// visual groups (barbell, spark) sharing one `fill`.

import React from 'react';
import Svg, { G, Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

export interface MonogramProps {
  size?: number;
  color?: string;
}

const BARBELL_PATH =
  'M23.29 37.44L38.33 31.37A1.76 1.76 0 0 1 40.63 32.34L41.68 34.96A1.76 1.76 0 0 1 40.71 37.25L25.67 43.33A1.76 1.76 0 0 1 23.37 42.35L22.32 39.74A1.76 1.76 0 0 1 23.29 37.44ZM18.63 33.43L25.1 49.45A4.06 4.06 0 0 1 22.86 54.73L21.22 55.39A4.06 4.06 0 0 1 15.95 53.15L9.47 37.13A4.06 4.06 0 0 1 11.71 31.85L13.35 31.19A4.06 4.06 0 0 1 18.63 33.43ZM48.05 21.54L54.53 37.56A4.06 4.06 0 0 1 52.29 42.84L50.65 43.5A4.06 4.06 0 0 1 45.37 41.26L38.9 25.24A4.06 4.06 0 0 1 41.14 19.96L42.78 19.3A4.06 4.06 0 0 1 48.05 21.54ZM9.55 40.14L13.91 50.93A2.47 2.47 0 0 1 12.54 54.15L12.05 54.34A2.47 2.47 0 0 1 8.84 52.98L4.48 42.19A2.47 2.47 0 0 1 5.84 38.98L6.33 38.78A2.47 2.47 0 0 1 9.55 40.14ZM55.16 21.71L59.52 32.5A2.47 2.47 0 0 1 58.16 35.72L57.67 35.92A2.47 2.47 0 0 1 54.45 34.55L50.09 23.76A2.47 2.47 0 0 1 51.46 20.55L51.95 20.35A2.47 2.47 0 0 1 55.16 21.71Z';

const SPARK_PATH =
  'M52.19 8.61Q53.46 12.63 57.48 13.9Q53.46 15.17 52.19 19.19Q50.92 15.17 46.9 13.9Q50.92 12.63 52.19 8.61Z';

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
        <Path d={BARBELL_PATH} />
        <Path d={SPARK_PATH} />
      </G>
    </Svg>
  );
}
