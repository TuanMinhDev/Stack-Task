import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type Colors, useColors } from '@/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  leading?: ReactNode;
  trailing?: ReactNode;
  tone?: keyof Colors;
  isSelected?: boolean;
  hasChevron?: boolean;
  onPress?: () => void;
}

export function ListRow({
  title,
  subtitle,
  icon,
  leading,
  trailing,
  tone = 'ink',
  isSelected = false,
  hasChevron = false,
  onPress,
}: ListRowProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected: isSelected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.primarySoft }]}
    >
      {leading ?? (icon && <Icon name={icon} color={tone === 'ink' ? 'primary' : tone} />)}
      <View style={styles.texts}>
        <Text color={tone} variant={isSelected ? 'strong' : 'body'}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="small" color="muted">
            {subtitle}
          </Text>
        )}
      </View>
      {trailing}
      {isSelected && <Icon name="checkmark" color="primary" />}
      {hasChevron && <Icon name="chevron-forward" size={17} color="faint" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  texts: { flex: 1, minWidth: 0 },
});
