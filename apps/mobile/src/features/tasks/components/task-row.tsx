import { type Task, addDays } from '@stack-task/shared';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { type ComponentRef, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Avatar, Checkbox, Icon, type IconName, Text } from '@/components/ui';
import { useCan } from '@/features/workspaces/hooks/use-workspaces';
import { todayDate } from '@/lib/format';
import { type Colors, createStyles, radius, useColors } from '@/theme';
import { completeTask, editTask, postponeTask } from '../actions';
import { useProjects } from '@/features/projects/hooks/use-projects';
import { PRIORITY_META } from '../meta';
import { useSelection } from '../selection-store';
import { TaskMeta } from './task-meta';

interface SwipeActionProps {
  label: string;
  icon: IconName;
  background: keyof Colors;
  color: keyof Colors;
  side: 'left' | 'right';
}

function SwipeAction({ label, icon, background, color, side }: SwipeActionProps) {
  const colors = useColors();
  return (
    <View
      style={[
        staticStyles.action,
        { backgroundColor: colors[background] },
        side === 'right' && staticStyles.actionRight,
      ]}
    >
      <Icon name={icon} color={color} />
      <Text variant="label" color={color}>
        {label}
      </Text>
    </View>
  );
}

function useToggleDone(task: Task) {
  const { data: projects } = useProjects();
  return () => {
    void Haptics.selectionAsync();
    if (!task.completedAt) return void completeTask(task);
    const project = projects?.find(({ id }) => id === task.projectId);
    const status = project?.statuses.find(({ category }) => category === 'TODO');
    if (status) void editTask(task, { status });
  };
}

interface TaskRowProps {
  task: Task;
  hasProject?: boolean;
}

export function TaskRow({ task, hasProject }: TaskRowProps) {
  const styles = useStyles();
  const colors = useColors();
  const swipeable = useRef<ComponentRef<typeof Swipeable>>(null);
  const { ids, toggle } = useSelection();
  const canEdit = useCan(task.workspaceId, 'MEMBER');
  const toggleDone = useToggleDone(task);
  const isSelecting = ids.length > 0;
  const isSelected = ids.includes(task.id);
  const isDone = Boolean(task.completedAt);

  const onSwipe = (direction: 'left' | 'right') => {
    swipeable.current?.close();
    if (direction === 'right') return toggleDone();
    const today = todayDate();
    const from = task.dueDate && task.dueDate > today ? task.dueDate : today;
    void postponeTask(task, addDays(from, 1));
  };

  return (
    <Swipeable
      ref={swipeable}
      enabled={canEdit && !isSelecting && !isDone}
      friction={1.6}
      leftThreshold={72}
      rightThreshold={72}
      containerStyle={styles.container}
      renderLeftActions={() => (
        <SwipeAction
          side="left"
          label="Xong"
          icon="checkmark"
          background="accent"
          color="onAccent"
        />
      )}
      renderRightActions={() => (
        <SwipeAction
          side="right"
          label="Dời 1 ngày"
          icon="arrow-forward"
          background="primarySoft"
          color="primary"
        />
      )}
      onSwipeableOpen={onSwipe}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Giữ để chọn nhiều việc"
        accessibilityState={{ selected: isSelected }}
        onPress={() => (isSelecting ? toggle(task.id) : router.push(`/task/${task.id}`))}
        onLongPress={() => {
          if (!canEdit) return;
          void Haptics.impactAsync();
          toggle(task.id);
        }}
        style={({ pressed }) => [
          styles.row,
          isSelected && { backgroundColor: colors.primarySoft },
          pressed && { opacity: 0.8 },
        ]}
      >
        <Checkbox
          isChecked={isSelecting ? isSelected : isDone}
          isDisabled={!canEdit}
          tint={colors[PRIORITY_META[task.priority].color]}
          label={isDone ? `Mở lại ${task.title}` : `Hoàn thành ${task.title}`}
          onPress={() => (isSelecting ? toggle(task.id) : toggleDone())}
        />
        <View style={styles.texts}>
          <Text numberOfLines={2} style={isDone && styles.done}>
            {task.title}
          </Text>
          <TaskMeta task={task} hasProject={hasProject} />
        </View>
        {task.assignee && <Avatar user={task.assignee} size={26} />}
      </Pressable>
    </Swipeable>
  );
}

const staticStyles = StyleSheet.create({
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  actionRight: { justifyContent: 'flex-end' },
});

const useStyles = createStyles((colors) => ({
  container: {
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: colors.surface,
  },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  done: { textDecorationLine: 'line-through', color: colors.muted },
}));
