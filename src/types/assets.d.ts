// Static font imports (Metro bundles .ttf as a numeric asset id).
declare module '*.ttf' {
  const value: number;
  export default value;
}
