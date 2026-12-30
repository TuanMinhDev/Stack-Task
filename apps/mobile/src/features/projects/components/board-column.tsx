import type { ProjectStatus, Task } from '@stack-task/shared';
import { type RefObject, useRef } from 'react';
import { View } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '@/components/ui';
import { LabelDot } from '@/features/tasks/components/label-sheet';
import { createStyles, radius } from '@/theme';
import { BoardCard } from './board-card';

export interface ColumnLayout {
  scrollY: number;
  cards: Map<string, { y: number; height: number }>;
}

export interface DragHandlers {
  onStart: (task: Task, x: number, y: number) => void;
  onMove: (x: number, y: number) => void;
  onEnd: (isDropped: boolean) => void;
}

interface DraggableCardProps extends DragHandlers {
  task: Task;
  isDragging: boolean;
  canDrag: boolean;
  onLayout: (y: number, height: number) => void;
}

function DraggableCard({
  task,
  isDragging,
  canDrag,
  onLayout,
  onStart,
  onMove,
  onEnd,
}: DraggableCardProps) {
  const start = (x: number, y: number) => onStart(task, x, y);
  const pan = usePanGesture({
    enabled: canDrag,
    activateAfterLongPress: 260,
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(start, event.absoluteX, event.absoluteY);
    },
    onUpdate: (event) => {
      'worklet';
      scheduleOnRN(onMove, event.absoluteX, event.absoluteY);
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(onEnd, !event.canceled);
    },
  });
  return (
    <GestureDetector gesture={pan} touchAction="auto" userSelect="none">
      <View
        style={{ opacity: isDragging ? 0.3 : 1 }}
        onLayout={({ nativeEvent: { layout } }) => onLayout(layout.y, layout.height)}
      >
        <BoardCard task={task} />
      </View>
    </GestureDetector>
  );
}

interface BoardColumnProps extends DragHandlers {
  status: ProjectStatus;
  tasks: Task[];
  width: number;
  draggingId: string | null;
  isTarget: boolean;
  canDrag: boolean;
  layouts: RefObject<Map<string, ColumnLayout>>;
}

export function BoardColumn({
  status,
  tasks,
  width,
  draggingId,
  isTarget,
  canDrag,
  layouts,
  ...handlers
}: BoardColumnProps) {
  const styles = useStyles();
  const layout = useRef<ColumnLayout>({ scrollY: 0, cards: new Map() });
  return (
    <View
      style={[styles.column, { width }, isTarget && styles.target]}
      onLayout={() => layouts.current.set(status.id, layout.current)}
    >
      <View style={styles.header}>
        <LabelDot color={status.color} />
        <Text variant="strong" numberOfLines={1} style={styles.name}>
          {status.name}
        </Text>
        <Text variant="label" color="muted">
          {tasks.length}
        </Text>
      </View>
      <ScrollView
        scrollEnabled={draggingId === null}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.cards}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => {
          layout.current.scrollY = nativeEvent.contentOffset.y;
        }}
      >
        {tasks.map((task) => (
          <DraggableCard
            key={task.id}
            task={task}
            canDrag={canDrag}
            isDragging={task.id === draggingId}
            onLayout={(y, height) => layout.current.cards.set(task.id, { y, height })}
            {...handlers}
          />
        ))}
        {tasks.length === 0 && (
          <Text variant="small" color="muted" align="center" style={styles.empty}>
            Chưa có việc
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  column: {
    borderRadius: radius.large,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingTop: 10,
  },
  target: { borderColor: colors.primary },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 34, paddingHorizontal: 5 },
  name: { flex: 1 },
  cards: { gap: 9, paddingTop: 4, paddingBottom: 90 },
  empty: { paddingVertical: 28 },
}));
