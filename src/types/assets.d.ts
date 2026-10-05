// Static font imports (Metro bundles .ttf as a numeric asset id).
declare module '*.ttf' {
  const value: number;
  export default value;
}

// Official brand images (e.g. Strava connect button, "Powered by" logo):
// bundled by Metro as numeric asset ids, rendered unmodified with expo-image.
declare module '*.png' {
  const value: number;
  export default value;
}

declare module '*.jpg' {
  const source: number;
  export default source;
}

// Exercise illustrations (assets/exercises, CC BY-SA 4.0): bundled by Metro as
// numeric asset ids, drawn and tinted by expo-image.
declare module '*.svg' {
  const source: number;
  export default source;
}
