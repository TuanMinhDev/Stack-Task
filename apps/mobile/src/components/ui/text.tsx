import {
  Text as NativeText,
  type TextProps as NativeTextProps,
  type TextStyle,
} from 'react-native';
import { type Colors, fonts, useColors } from '@/theme';

const VARIANTS = {
  display: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  strong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19 },
} satisfies Record<string, TextStyle>;

export interface TextProps extends NativeTextProps {
  variant?: keyof typeof VARIANTS;
  color?: keyof Colors;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', color = 'ink', align, style, ...props }: TextProps) {
  const colors = useColors();
  return (
    <NativeText
      maxFontSizeMultiplier={1.4}
      {...props}
      style={[VARIANTS[variant], { color: colors[color], textAlign: align }, style]}
    />
  );
}
