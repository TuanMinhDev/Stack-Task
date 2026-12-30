import type { Task } from '@stack-task/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { startFocus } from '@/features/focus/use-focus';
import { TaskMeta } from '@/features/tasks/components/task-meta';
import { formatMinutes } from '@/lib/format';
import { createStyles } from '@/theme';
import { ReasonTag } from './reason-tag';

export function StackCard({ task }: { task: Task }) {
  const styles = useStyles();
  const nextSubtask = task.subtasks.find(({ isDone }) => !isDone);
  const focus = async () => {
    await startFocus(task);
    router.push('/focus');
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mở ${task.title}`}
      onPress={() => router.push(`/task/${task.id}`)}
      style={styles.card}
    >
      <ReasonTag task={task} />
      <Text variant="title" numberOfLines={3}>
        {task.title}
      </Text>
      <TaskMeta task={task} />
      {nextSubtask ? (
        <View style={styles.next}>
          <Text variant="small" color="muted">
            Bước tiếp theo
          </Text>
          <Text numberOfLines={2}>{nextSubtask.title}</Text>
        </View>
      ) : (
        task.description !== '' && (
          <Text color="muted" numberOfLines={3}>
            {task.description}
          </Text>
        )
      )}
      <View style={styles.spacer} />
      <Button
        icon="timer-outline"
        label={
          task.estimateMinutes
            ? `Bắt đầu, khoảng ${formatMinutes(task.estimateMinutes)}`
            : 'Bắt đầu'
        }
        onPress={() => void focus()}
      />
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  card: { flex: 1, padding: 20, gap: 10 },
  next: { gap: 2, paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: colors.accent },
  spacer: { flex: 1 },
}));
