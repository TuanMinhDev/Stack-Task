import type { Task } from '@stack-task/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { IconButton, SortableList, Text } from '@/components/ui';
import { formatDue, formatMinutes, isOverdue } from '@/lib/format';
import { createStyles, radius } from '@/theme';

const ROW_HEIGHT = 62;

interface StackListProps {
  tasks: Task[];
  onChange: (tasks: Task[]) => void;
  startIndex?: number;
}

export function StackList({ tasks, onChange, startIndex = 1 }: StackListProps) {
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <SortableList
        items={tasks}
        rowHeight={ROW_HEIGHT}
        keyOf={({ id }) => id}
        labelOf={({ title }) => title}
        onReorder={onChange}
        renderItem={(task, index) => {
          const details = [
            formatDue(task),
            task.estimateMinutes ? formatMinutes(task.estimateMinutes) : null,
          ].filter(Boolean);
          return (
            <View style={styles.row}>
              <Text variant="label" color="muted" style={styles.order}>
                {index + startIndex}
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.texts}
                onPress={() => router.push(`/task/${task.id}`)}
              >
                <Text numberOfLines={1}>{task.title}</Text>
                <Text
                  variant="small"
                  numberOfLines={1}
                  color={isOverdue(task) ? 'danger' : 'muted'}
                >
                  {details.length > 0 ? details.join(', ') : task.projectName}
                </Text>
              </Pressable>
              <IconButton
                icon="close"
                size={18}
                color="faint"
                label={`Bỏ ${task.title} khỏi chồng`}
                onPress={() => onChange(tasks.filter(({ id }) => id !== task.id))}
              />
            </View>
          );
        }}
      />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  box: {
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
  order: { width: 26 },
  texts: { flex: 1, minWidth: 0 },
}));
