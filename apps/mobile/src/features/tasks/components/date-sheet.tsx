import { type Recurrence, addDays, weekdayOf } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, MonthGrid, Sheet } from '@/components/ui';
import { currentTime, todayDate } from '@/lib/format';
import { TimeRow } from './time-row';
import { RecurrenceEditor } from './recurrence-editor';

export interface DateValue {
  dueDate: string | null;
  dueTime: string | null;
  recurrence: Recurrence | null;
}

interface DateSheetProps {
  isOpen: boolean;
  value: DateValue;
  onChange: (value: DateValue) => void;
  onClose: () => void;
}

function nextHour(): string {
  const hour = Math.min(23, Number(currentTime().slice(0, 2)) + 1);
  return `${String(hour).padStart(2, '0')}:00`;
}

export function DateSheet({ isOpen, value, onChange, onClose }: DateSheetProps) {
  const today = todayDate();
  const [month, setMonth] = useState(value.dueDate ?? today);
  const daysToMonday = (8 - weekdayOf(today)) % 7 || 7;
  const shortcuts = [
    { label: 'Hôm nay', date: today },
    { label: 'Ngày mai', date: addDays(today, 1) },
    { label: 'Thứ hai tới', date: addDays(today, daysToMonday) },
  ];
  const select = (dueDate: string) => {
    setMonth(dueDate);
    onChange({ ...value, dueDate });
  };
  return (
    <Sheet
      isOpen={isOpen}
      title="Hạn"
      onClose={onClose}
      footer={<Button label="Xong" onPress={onClose} />}
    >
      <View style={styles.chips}>
        {shortcuts.map(({ label, date }) => (
          <Chip
            key={label}
            label={label}
            isActive={value.dueDate === date}
            onPress={() => select(date)}
          />
        ))}
        {value.dueDate && (
          <Chip
            label="Bỏ hạn"
            icon="close"
            onPress={() => onChange({ dueDate: null, dueTime: null, recurrence: null })}
          />
        )}
      </View>
      <Card>
        <MonthGrid
          month={month}
          selected={value.dueDate}
          onSelect={select}
          onMonthChange={setMonth}
        />
      </Card>
      {value.dueDate &&
        (value.dueTime ? (
          <TimeRow value={value.dueTime} onChange={(dueTime) => onChange({ ...value, dueTime })} />
        ) : (
          <Button
            tone="soft"
            icon="time-outline"
            label="Thêm giờ"
            onPress={() => onChange({ ...value, dueTime: nextHour() })}
          />
        ))}
      {value.dueDate && (
        <RecurrenceEditor
          value={value.recurrence}
          dueDate={value.dueDate}
          onChange={(recurrence) => onChange({ ...value, recurrence })}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: { flexDirection: 'row', alignItems: 'center' },
});
