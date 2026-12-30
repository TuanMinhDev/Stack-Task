import type { Task } from '@stack-task/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Avatar, Text } from '@/components/ui';
import { TaskMeta } from '@/features/tasks/components/task-meta';
import { PRIORITY_META } from '@/features/tasks/meta';
import { createStyles, radius, useColors } from '@/theme';
import { isAfterDrag } from '../drag-guard';

export function BoardCardContent({ task }: { task: Task }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.card}>
      <View
        style={[styles.priority, { backgroundColor: colors[PRIORITY_META[task.priority].color] }]}
      />
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={3}>
          {task.title}
        </Text>
        {task.assignee && <Avatar user={task.assignee} size={24} />}
      </View>
      <TaskMeta task={task} hasProject={false} />
    </View>
  );
}

export function BoardCard({ task }: { task: Task }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Giữ rồi kéo để chuyển cột"
      onPress={() => {
        if (!isAfterDrag()) router.push(`/task/${task.id}`);
      }}
    >
      <BoardCardContent task={task} />
    </Pressable>
  );
}

const useStyles = createStyles((colors) => ({
  card: {
    padding: 12,
    paddingLeft: 16,
    gap: 6,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.raised,
    overflow: 'hidden',
  },
  priority: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  header: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  title: { flex: 1 },
}));
