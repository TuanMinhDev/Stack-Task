import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './text';

interface SectionProps {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}

export function Section({ title, count, action, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text variant="strong" accessibilityRole="header">
          {title}
        </Text>
        {count !== undefined && (
          <Text variant="label" color="muted">
            {count}
          </Text>
        )}
        <View style={styles.spacer} />
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  spacer: { flex: 1 },
});
