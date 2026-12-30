import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, Card, ListRow, Text } from '@/components/ui';
import { useIsDark } from '@/theme';

const toDate = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours!, minutes!, 0, 0);
  return date;
};

const toTime = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export interface TimeRowProps {
  value: string;
  onChange: (time: string | null) => void;
}

export function TimeRow({ value, onChange }: TimeRowProps) {
  const isDark = useIsDark();
  const [isOpen, setIsOpen] = useState(false);
  const isAndroid = Platform.OS === 'android';
  return (
    <Card isFlush>
      <ListRow
        icon="time-outline"
        title="Giờ"
        onPress={isAndroid ? () => setIsOpen(true) : undefined}
        trailing={
          <View style={styles.time}>
            {isAndroid && <Text variant="strong">{value}</Text>}
            {(!isAndroid || isOpen) && (
              <DateTimePicker
                mode="time"
                is24Hour
                minuteInterval={5}
                display={isAndroid ? 'default' : 'compact'}
                locale="vi-VN"
                themeVariant={isDark ? 'dark' : 'light'}
                value={toDate(value)}
                onChange={(event, date) => {
                  setIsOpen(false);
                  if (event.type === 'set' && date) onChange(toTime(date));
                }}
              />
            )}
            <Button isCompact tone="ghost" label="Bỏ giờ" onPress={() => onChange(null)} />
          </View>
        }
      />
    </Card>
  );
}

const styles = StyleSheet.create({ time: { flexDirection: 'row', alignItems: 'center', gap: 4 } });
