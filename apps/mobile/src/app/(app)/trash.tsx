import { type Task, addDays, daysBetween, toLocalDate } from '@stack-task/shared';
import { useMutation } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Button, Card, EmptyState, QueryState, Screen, Text } from '@/components/ui';
import { reportError } from '@/features/tasks/actions';
import { refreshTasks } from '@/features/tasks/cache';
import { useTrash } from '@/features/tasks/hooks/use-tasks';
import { api } from '@/lib/api-client';
import { deviceTimezone, todayDate } from '@/lib/format';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

const KEEP_DAYS = 30;

function daysLeft(deletedAt: string): number {
  const expires = addDays(toLocalDate(new Date(deletedAt), deviceTimezone), KEEP_DAYS);
  return Math.max(0, daysBetween(todayDate(), expires));
}

export default function TrashScreen() {
  const query = useTrash();
  const restore = useMutation({
    mutationFn: (id: string) => api.post<Task>(`/tasks/${id}/restore`),
    onSuccess: () => showToast('Đã khôi phục'),
    onError: reportError,
    onSettled: refreshTasks,
  });
  const purge = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/tasks/${id}`),
    onError: reportError,
    onSettled: refreshTasks,
  });
  const confirmPurge = ({ id, title }: Task) =>
    showAlert('Xóa vĩnh viễn?', `“${title}” sẽ không lấy lại được.`, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => purge.mutate(id) },
    ]);
  return (
    <Screen
      hasBack
      title="Thùng rác"
      subtitle={`Tự xóa sau ${KEEP_DAYS} ngày`}
      onRefresh={query.refetch}
      isRefreshing={query.isRefetching}
    >
      <QueryState query={query}>
        {(tasks) =>
          tasks.length === 0 ? (
            <EmptyState icon="trash-outline" title="Thùng rác trống" />
          ) : (
            tasks.map((task) => (
              <Card key={task.id} style={styles.card}>
                <Text variant="strong">{task.title}</Text>
                <Text variant="small" color="muted">
                  {`${task.projectName}, còn ${daysLeft(task.deletedAt!)} ngày`}
                </Text>
                <View style={styles.row}>
                  <Button
                    isCompact
                    tone="soft"
                    icon="arrow-undo-outline"
                    label="Khôi phục"
                    onPress={() => restore.mutate(task.id)}
                  />
                  <Button
                    isCompact
                    tone="danger"
                    label="Xóa hẳn"
                    onPress={() => confirmPurge(task)}
                  />
                </View>
              </Card>
            ))
          )
        }
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
});
