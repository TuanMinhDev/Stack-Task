import type { Recurrence, RecurrenceFrequency } from '@stack-task/shared';
import { weekdayOf } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Card, Chip, IconButton, Text } from '@/components/ui';
import { WEEKDAYS, formatRecurrence } from '@/lib/format';

interface RecurrenceEditorProps {
  value: Recurrence | null;
  dueDate: string;
  onChange: (value: Recurrence | null) => void;
}

const OPTIONS: { value: RecurrenceFrequency | null; label: string }[] = [
  { value: null, label: 'Không' },
  { value: 'DAILY', label: 'Ngày' },
  { value: 'WEEKLY', label: 'Tuần' },
  { value: 'MONTHLY', label: 'Tháng' },
];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function RecurrenceEditor({ value, dueDate, onChange }: RecurrenceEditorProps) {
  const start = (frequency: RecurrenceFrequency | null) => {
    if (!frequency) return onChange(null);
    const weekdays = frequency === 'WEEKLY' ? [weekdayOf(dueDate)] : [];
    onChange({ frequency, interval: 1, weekdays, until: null });
  };
  const toggleDay = (day: number) => {
    if (!value) return;
    const weekdays = value.weekdays.includes(day)
      ? value.weekdays.filter((selected) => selected !== day)
      : [...value.weekdays, day];
    if (weekdays.length > 0) onChange({ ...value, weekdays });
  };
  const setInterval = (interval: number) => value && onChange({ ...value, interval });
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text variant="strong">Lặp lại</Text>
        {value && (
          <Text variant="small" color="muted">
            {formatRecurrence(value)}
          </Text>
        )}
      </View>
      <View style={styles.row}>
        {OPTIONS.map(({ value: frequency, label }) => (
          <Chip
            key={label}
            label={label}
            isActive={(value?.frequency ?? null) === frequency}
            onPress={() => start(frequency)}
          />
        ))}
      </View>
      {value && (
        <View style={styles.stepper}>
          <Text color="muted">Cách nhau</Text>
          <IconButton
            icon="remove-circle-outline"
            label="Giảm"
            color="primary"
            isDisabled={value.interval <= 1}
            onPress={() => setInterval(value.interval - 1)}
          />
          <Text variant="strong">{value.interval}</Text>
          <IconButton
            icon="add-circle-outline"
            label="Tăng"
            color="primary"
            isDisabled={value.interval >= 30}
            onPress={() => setInterval(value.interval + 1)}
          />
        </View>
      )}
      {value?.frequency === 'WEEKLY' && (
        <View style={styles.row}>
          {DAY_ORDER.map((day) => (
            <Chip
              key={day}
              label={WEEKDAYS[day]!}
              isActive={value.weekdays.includes(day)}
              onPress={() => toggleDay(day)}
            />
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
