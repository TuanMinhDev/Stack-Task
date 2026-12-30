const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Mac OS X/, 'máy Mac'],
  [/Windows/, 'máy Windows'],
];
const BROWSERS: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'],
  [/Safari/, 'Safari'],
];

const match = (list: [RegExp, string][], fallback: string) =>
  list.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] ?? fallback;

export const deviceName = (): string =>
  `${match(BROWSERS, 'Trình duyệt')} trên ${match(SYSTEMS, 'máy tính')}`;
