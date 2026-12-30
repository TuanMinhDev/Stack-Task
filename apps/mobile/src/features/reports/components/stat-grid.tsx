import { StyleSheet, View } from 'react-native';
import { Card, Text } from '@/components/ui';
import type { Colors } from '@/theme';

export interface Stat {
  label: string;
  value: string;
  note?: string;
  tone?: keyof Colors;
}

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <View style={styles.grid}>
      {stats.map(({ label, value, note, tone }) => (
        <Card key={label} style={styles.card}>
          <Text variant="small" color="muted">
            {label}
          </Text>
          <Text variant="title" color={tone}>
            {value}
          </Text>
          {note && (
            <Text variant="small" color="muted">
              {note}
            </Text>
          )}
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexGrow: 1, flexBasis: '46%', padding: 13 },
});
