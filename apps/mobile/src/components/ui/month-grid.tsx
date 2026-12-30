import { addDays, addMonths, weekdayOf } from '@stack-task/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { WEEKDAYS, todayDate } from '@/lib/format';
import { radius, useColors } from '@/theme';
import { IconButton } from './icon-button';
import { Text } from './text';

interface MonthGridProps {
  month: string;
  selected: string | null;
  dots?: Map<string, string[]>;
  onSelect: (date: string) => void;
  onMonthChange: (month: string) => void;
}

const HEADERS = [...WEEKDAYS.slice(1), WEEKDAYS[0]!];

function weeksOf(month: string): string[][] {
  const first = `${month.slice(0, 7)}-01`;
  const start = addDays(first, -((weekdayOf(first) + 6) % 7));
  const next = addMonths(first, 1);
  const weeks: string[][] = [];
  for (let day = start; day < next; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(day, index)));
  }
  return weeks;
}

export function MonthGrid({ month, selected, dots, onSelect, onMonthChange }: MonthGridProps) {
  const colors = useColors();
  const today = todayDate();
  const [year, monthNumber] = month.split('-').map(Number);
  return (
    <View>
      <View style={styles.header}>
        <IconButton
          icon="chevron-back"
          label="Tháng trước"
          onPress={() => onMonthChange(addMonths(month, -1))}
        />
        <Text variant="strong">{`Tháng ${monthNumber}, ${year}`}</Text>
        <IconButton
          icon="chevron-forward"
          label="Tháng sau"
          onPress={() => onMonthChange(addMonths(month, 1))}
        />
      </View>
      <View style={styles.week}>
        {HEADERS.map((name) => (
          <Text key={name} variant="small" color="muted" align="center" style={styles.cell}>
            {name}
          </Text>
        ))}
      </View>
      {weeksOf(month).map((week) => (
        <View key={week[0]} style={styles.week}>
          {week.map((date) => {
            const isSelected = date === selected;
            const isOutside = date.slice(0, 7) !== month.slice(0, 7);
            const color = isSelected
              ? 'onPrimary'
              : date === today
                ? 'primary'
                : isOutside
                  ? 'faint'
                  : 'ink';
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={`Ngày ${Number(date.slice(8))} tháng ${Number(date.slice(5, 7))}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(date)}
                style={styles.cell}
              >
                <View style={[styles.day, isSelected && { backgroundColor: colors.primary }]}>
                  <Text variant={date === today || isSelected ? 'strong' : 'body'} color={color}>
                    {Number(date.slice(8))}
                  </Text>
                </View>
                <View style={styles.dots}>
                  {dots
                    ?.get(date)
                    ?.slice(0, 3)
                    .map((tint, index) => (
                      <View key={index} style={[styles.dot, { backgroundColor: tint }]} />
                    ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  day: {
    width: 38,
    height: 36,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', gap: 3, height: 6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
