import { Pressable, StyleSheet } from 'react-native';
import { radius, useColors } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface ChipProps {
  label: string;
  icon?: IconName;
  tint?: string;
  isActive?: boolean;
  onPress?: () => void;
  onClear?: () => void;
}

export function Chip({ label, icon, tint, isActive = false, onPress, onClear }: ChipProps) {
  const colors = useColors();
  const foreground = isActive ? 'onPrimary' : 'ink';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: isActive ? colors.primary : colors.surface,
          borderColor: isActive ? colors.primary : colors.line,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon && <Icon name={icon} size={16} color={foreground} tint={isActive ? undefined : tint} />}
      <Text variant="label" color={foreground} numberOfLines={1}>
        {label}
      </Text>
      {onClear && (
        <Pressable accessibilityLabel={`Bỏ ${label}`} hitSlop={12} onPress={onClear}>
          <Icon name="close" size={15} color={foreground} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    maxWidth: 260,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
