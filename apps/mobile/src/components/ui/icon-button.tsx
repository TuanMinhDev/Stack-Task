import { Pressable, StyleSheet, View } from 'react-native';
import { type Colors, HIT_SLOP, useColors } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: keyof Colors;
  size?: number;
  badge?: number;
  isDisabled?: boolean;
}

export function IconButton({
  icon,
  label,
  onPress,
  color = 'ink',
  size = 22,
  badge = 0,
  isDisabled = false,
}: IconButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      disabled={isDisabled}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: isDisabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} size={size} color={color} />
      {badge > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.danger }]}>
          <Text variant="label" style={styles.badgeText}>
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 0,
    right: -2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, lineHeight: 14 },
});
