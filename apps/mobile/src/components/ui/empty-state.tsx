import { StyleSheet, View } from 'react-native';
import { useColors } from '@/theme';
import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const colors = useColors();
  return (
    <View style={styles.box}>
      <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size={28} color="primary" />
      </View>
      <Text variant="heading" align="center">
        {title}
      </Text>
      {message && (
        <Text color="muted" align="center">
          {message}
        </Text>
      )}
      {action && <Button isCompact tone="soft" style={styles.action} {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 6, paddingVertical: 40, paddingHorizontal: 32 },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { marginTop: 10 },
});
