import { type Task, addDays, toLocalDate } from '@stack-task/shared';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, IconButton, QueryState, Screen, Section } from '@/components/ui';
import { DayHero } from '@/features/stack/components/day-hero';
import { SyncBanner } from '@/features/sync/components/sync-banner';
import { AddTaskButton } from '@/features/tasks/components/add-task-button';
import { BulkBar } from '@/features/tasks/components/bulk-bar';
import { TaskRow } from '@/features/tasks/components/task-row';
import { useMyTasks } from '@/features/tasks/hooks/use-tasks';
import { deviceTimezone, todayDate } from '@/lib/format';

const UPCOMING_DAYS = 7;

function groupTasks(tasks: Task[]) {
  const today = todayDate();
  const limit = addDays(today, UPCOMING_DAYS);
  const open = tasks.filter(({ completedAt }) => !completedAt);
  const byTime = (a: Task, b: Task) => (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99');
  const byDate = (a: Task, b: Task) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '');
  return [
    { title: 'Quá hạn', tasks: open.filter((t) => t.dueDate && t.dueDate < today).sort(byDate) },
    { title: 'Hôm nay', tasks: open.filter((t) => t.dueDate === today).sort(byTime) },
    {
      title: '7 ngày tới',
      tasks: open.filter((t) => t.dueDate && t.dueDate > today && t.dueDate <= limit).sort(byDate),
    },
    { title: 'Chưa có hạn', tasks: open.filter((t) => !t.dueDate) },
    {
      title: 'Đã xong hôm nay',
      tasks: tasks.filter(
        ({ completedAt }) =>
          completedAt && toLocalDate(new Date(completedAt), deviceTimezone) === today,
      ),
    },
  ].filter((group) => group.tasks.length > 0);
}

export default function TodayScreen() {
  const query = useMyTasks();
  const tasks = query.data;
  const groups = useMemo(() => groupTasks(tasks ?? []), [tasks]);
  return (
    <View style={styles.screen}>
      <Screen
        title="Hôm nay"
        actions={
          <>
            <IconButton icon="search" label="Tìm kiếm" onPress={() => router.push('/search')} />
            <IconButton
              icon="funnel-outline"
              label="Bộ lọc"
              onPress={() => router.push('/filters')}
            />
          </>
        }
        onRefresh={query.refetch}
        isRefreshing={query.isRefetching}
      >
        <SyncBanner />
        <QueryState query={query}>
          {(data) => (
            <>
              <DayHero tasks={data} />
              {groups.length === 0 && (
                <EmptyState
                  icon="leaf-outline"
                  title="Chưa có việc nào"
                  message="Gõ một câu như “Gửi báo cáo 9h sáng mai”, app tự tách ngày giờ."
                  action={{ label: 'Thêm việc đầu tiên', onPress: () => router.push('/task/new') }}
                />
              )}
              {groups.map((group) => (
                <Section key={group.title} title={group.title} count={group.tasks.length}>
                  {group.tasks.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </Section>
              ))}
              <View style={styles.spacer} />
            </>
          )}
        </QueryState>
      </Screen>
      <AddTaskButton />
      <BulkBar tasks={tasks ?? []} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 }, spacer: { height: 50 } });
