import { type Task, isBlocked } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Icon, type IconName, Text } from '@/components/ui';
import { formatDue, isOverdue } from '@/lib/format';
import type { Colors } from '@/theme';

interface MetaItemProps {
  icon?: IconName;
  label: string;
  color?: keyof Colors;
}

function MetaItem({ icon, label, color = 'muted' }: MetaItemProps) {
  return (
    <View style={styles.item}>
      {icon && <Icon name={icon} size={13} color={color} />}
      <Text variant="small" color={color} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function TaskMeta({ task, hasProject = true }: { task: Task; hasProject?: boolean }) {
  const due = formatDue(task);
  const doneSubtasks = task.subtasks.filter(({ isDone }) => isDone).length;
  const isLate = isOverdue(task);
  return (
    <View style={styles.row}>
      {due && (
        <MetaItem
          icon={task.recurrence ? 'repeat' : 'calendar-outline'}
          label={due}
          color={isLate ? 'danger' : 'muted'}
        />
      )}
      {hasProject && (
        <View style={styles.item}>
          <View style={[styles.dot, { backgroundColor: task.projectColor }]} />
          <Text variant="small" color="muted" numberOfLines={1} style={styles.project}>
            {task.projectName}
          </Text>
        </View>
      )}
      {!task.completedAt && isBlocked(task) && (
        <MetaItem icon="lock-closed-outline" label="Phải chờ" color="warning" />
      )}
      {task.reviewState === 'PENDING' && <MetaItem icon="eye-outline" label="Chờ duyệt" />}
      {task.reviewState === 'REJECTED' && (
        <MetaItem icon="arrow-undo-outline" label="Bị trả lại" color="danger" />
      )}
      {task.subtasks.length > 0 && (
        <MetaItem icon="checkbox-outline" label={`${doneSubtasks}/${task.subtasks.length}`} />
      )}
      {task.commentCount > 0 && (
        <MetaItem icon="chatbubble-outline" label={String(task.commentCount)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 11, rowGap: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 3 },
  project: { maxWidth: 160 },
});
