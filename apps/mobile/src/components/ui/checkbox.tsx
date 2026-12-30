import { Pressable, StyleSheet, View } from 'react-native';
import { HIT_SLOP, useColors } from '@/theme';
import { Icon } from './icon';

interface CheckboxProps {
  isChecked: boolean;
  label: string;
  onPress: () => void;
  tint?: string;
  size?: number;
  isDisabled?: boolean;
}

export function Checkbox({
  isChecked,
  label,
  onPress,
  tint,
  size = 24,
  isDisabled,
}: CheckboxProps) {
  const colors = useColors();
  const color = tint ?? colors.primary;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: isChecked }}
      disabled={isDisabled}
      hitSlop={HIT_SLOP}
      onPress={onPress}
    >
      <View
        style={[
          styles.box,
          { width: size, height: size, borderRadius: size / 3, borderColor: color },
          isChecked && { backgroundColor: colors.success, borderColor: colors.success },
        ]}
      >
        {isChecked && <Icon name="checkmark" size={size * 0.7} color="surface" />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
