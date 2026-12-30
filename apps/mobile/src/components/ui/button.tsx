import { ActivityIndicator, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { type Colors, radius, useColors } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

type Tone = 'primary' | 'accent' | 'soft' | 'ghost' | 'danger';

const TONES: Record<Tone, { background?: keyof Colors; color: keyof Colors }> = {
  primary: { background: 'primary', color: 'onPrimary' },
  accent: { background: 'accent', color: 'onAccent' },
  soft: { background: 'primarySoft', color: 'primary' },
  ghost: { color: 'primary' },
  danger: { background: 'dangerSoft', color: 'danger' },
};

interface ButtonProps {
  label: string;
  onPress: () => void;
  tone?: Tone;
  icon?: IconName;
  isLoading?: boolean;
  isDisabled?: boolean;
  isCompact?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  tone = 'primary',
  icon,
  isLoading = false,
  isDisabled = false,
  isCompact = false,
  style,
}: ButtonProps) {
  const colors = useColors();
  const { background, color } = TONES[tone];
  const isBlocked = isDisabled || isLoading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isBlocked, busy: isLoading }}
      disabled={isBlocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isCompact && styles.compact,
        { backgroundColor: background ? colors[background] : 'transparent' },
        { opacity: isDisabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        icon && <Icon name={icon} size={isCompact ? 16 : 19} color={color} />
      )}
      <Text variant={isCompact ? 'label' : 'strong'} color={color} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  compact: { minHeight: 38, paddingHorizontal: 14, gap: 6 },
});
