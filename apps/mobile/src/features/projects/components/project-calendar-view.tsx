import type { Task } from '@stack-task/shared';
import { useMemo, useState } from 'react';
import { Card, EmptyState, MonthGrid, Section } from '@/components/ui';
import { PRIORITY_META } from '@/features/tasks/meta';
import { TaskRow } from '@/features/tasks/components/task-row';
import { formatLongDay, todayDate } from '@/lib/format';
import { useColors } from '@/theme';

export function ProjectCalendarView({ tasks }: { tasks: Task[] }) {
  const colors = useColors();
  const [selected, setSelected] = useState(todayDate);
  const [month, setMonth] = useState(todayDate);
  const dots = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const { dueDate, completedAt, priority } of tasks) {
      if (!dueDate) continue;
      const tint = completedAt ? colors.success : colors[PRIORITY_META[priority].color];
      map.set(dueDate, [...(map.get(dueDate) ?? []), tint]);
    }
    return map;
  }, [tasks, colors]);
  const onDay = tasks.filter(({ dueDate }) => dueDate === selected);
  const undated = tasks.filter(({ dueDate, completedAt }) => !dueDate && !completedAt);
  return (
    <>
      <Card>
        <MonthGrid
          month={month}
          selected={selected}
          dots={dots}
          onMonthChange={setMonth}
          onSelect={(date) => {
            setSelected(date);
            setMonth(date);
          }}
        />
      </Card>
      <Section title={formatLongDay(selected)} count={onDay.length}>
        {onDay.map((task) => (
          <TaskRow key={task.id} task={task} hasProject={false} />
        ))}
        {onDay.length === 0 && <EmptyState icon="calendar-outline" title="Ngày này chưa có việc" />}
      </Section>
      {undated.length > 0 && (
        <Section title="Chưa có hạn" count={undated.length}>
          {undated.map((task) => (
            <TaskRow key={task.id} task={task} hasProject={false} />
          ))}
        </Section>
      )}
    </>
  );
}
