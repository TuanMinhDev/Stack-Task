import { useMemo } from 'react';
import {
  type ImageStyle,
  StyleSheet,
  type TextStyle,
  type ViewStyle,
  useColorScheme,
} from 'react-native';
import { usePreferences } from '@/stores/preferences-store';
import { type Colors, darkColors, lightColors } from './colors';

export * from './colors';
export * from './tokens';

export function useIsDark(): boolean {
  const system = useColorScheme();
  const appearance = usePreferences((state) => state.appearance);
  return appearance === 'system' ? system === 'dark' : appearance === 'dark';
}

export function useColors(): Colors {
  return useIsDark() ? darkColors : lightColors;
}

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function createStyles<T extends NamedStyles<T>>(
  build: (colors: Colors) => T & NamedStyles<T>,
): () => T {
  return function useStyles() {
    const colors = useColors();
    return useMemo(() => StyleSheet.create(build(colors)) as T, [colors]);
  };
}
