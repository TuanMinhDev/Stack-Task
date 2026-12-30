import { StyleSheet, View } from 'react-native';
import { Button, Card, ListRow } from '@/components/ui';
import { fonts, useColors, useIsDark } from '@/theme';
import type { TimeRowProps } from './time-row';

export function TimeRow({ value, onChange }: TimeRowProps) {
  const colors = useColors();
  const isDark = useIsDark();
  return (
    <Card isFlush>
      <ListRow
        icon="time-outline"
        title="Giờ"
        trailing={
          <View style={styles.time}>
            <input
              type="time"
              aria-label="Giờ"
              value={value}
              onChange={({ target }) => target.value && onChange(target.value)}
              style={{
                fontFamily: fonts.semibold,
                fontSize: 16,
                padding: '6px 8px',
                borderRadius: 8,
                border: `1px solid ${colors.line}`,
                color: colors.ink,
                background: colors.background,
                colorScheme: isDark ? 'dark' : 'light',
              }}
            />
            <Button isCompact tone="ghost" label="Bỏ giờ" onPress={() => onChange(null)} />
          </View>
        }
      />
    </Card>
  );
}

const styles = StyleSheet.create({ time: { flexDirection: 'row', alignItems: 'center', gap: 4 } });
