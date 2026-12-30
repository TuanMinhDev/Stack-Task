import type { Project, ProjectStatus, Task } from '@stack-task/shared';
import * as Haptics from 'expo-haptics';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { moveTask, statusPatch } from '@/features/tasks/actions';
import { taskKeys } from '@/features/tasks/cache';
import { queryClient } from '@/lib/query-client';
import { markDragging } from '../drag-guard';
import { useScrollLock } from '../hooks/use-scroll-lock';
import { BoardCardContent } from './board-card';
import { BoardColumn, type ColumnLayout } from './board-column';

const GAP = 12;
const HEADER_HEIGHT = 48;
const EDGE = 56;
const SCROLL_STEP = 9;

interface Drag {
  task: Task;
  width: number;
}

function placeTask(tasks: Task[], task: Task, status: ProjectStatus, afterId: string | null) {
  const moved = { ...task, ...statusPatch(status, task) };
  const others = tasks.filter(({ id }) => id !== task.id);
  const anchor = afterId ? others.findIndex(({ id }) => id === afterId) + 1 : 0;
  return [...others.slice(0, anchor), moved, ...others.slice(anchor)];
}

interface ProjectBoardViewProps {
  project: Project;
  tasks: Task[];
  canEdit: boolean;
}

export function ProjectBoardView({ project, tasks, canEdit }: ProjectBoardViewProps) {
  const { width: windowWidth } = useWindowDimensions();
  const columnWidth = Math.min(300, windowWidth * 0.78);
  const stride = columnWidth + GAP;
  const board = useRef<ComponentRef<typeof View>>(null);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const origin = useRef({ x: 0, y: 0, width: 0 });
  const scrollX = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const layouts = useRef(new Map<string, ColumnLayout>());
  const [drag, setDrag] = useState<Drag | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const { statuses } = project;

  const columnAt = (absoluteX: number): ProjectStatus => {
    const inside = absoluteX - origin.current.x + scrollX.current - GAP;
    const index = Math.floor(inside / stride);
    return statuses[Math.min(statuses.length - 1, Math.max(0, index))]!;
  };
  const refreshTarget = () => {
    const { id } = columnAt(pointer.current.x);
    setTargetId((current) => (current === id ? current : id));
  };

  useEffect(() => {
    if (!drag) return;
    const timer = setInterval(() => {
      const inside = pointer.current.x - origin.current.x;
      const direction = inside < EDGE ? -1 : inside > origin.current.width - EDGE ? 1 : 0;
      if (direction === 0) return;
      const limit = Math.max(0, statuses.length * stride + GAP - origin.current.width);
      const next = Math.min(limit, Math.max(0, scrollX.current + direction * SCROLL_STEP));
      if (next === scrollX.current) return;
      scrollX.current = next;
      scroller.current?.scrollTo({ x: next, animated: false });
      refreshTarget();
    }, 16);
    return () => clearInterval(timer);
  });

  useScrollLock(drag !== null);

  const start = (task: Task, absoluteX: number, absoluteY: number) => {
    markDragging(true);
    board.current?.measureInWindow((left, top, width) => {
      origin.current = { x: left, y: top, width };
      pointer.current = { x: absoluteX, y: absoluteY };
      x.set(absoluteX - left);
      y.set(absoluteY - top);
      void Haptics.impactAsync();
      setDrag({ task, width: columnWidth - 22 });
      refreshTarget();
    });
  };
  const move = (absoluteX: number, absoluteY: number) => {
    pointer.current = { x: absoluteX, y: absoluteY };
    x.set(absoluteX - origin.current.x);
    y.set(absoluteY - origin.current.y);
    if (drag) refreshTarget();
  };
  const end = (isDropped: boolean) => {
    const current = drag;
    markDragging(false);
    setDrag(null);
    setTargetId(null);
    if (!current || !isDropped) return;
    const { task } = current;
    const status = columnAt(pointer.current.x);
    const layout = layouts.current.get(status.id);
    const dropY = pointer.current.y - origin.current.y - HEADER_HEIGHT + (layout?.scrollY ?? 0);
    const above = tasks.filter(({ id, statusId }) => {
      const card = layout?.cards.get(id);
      return statusId === status.id && id !== task.id && card && card.y + card.height / 2 < dropY;
    });
    const afterId = above.at(-1)?.id ?? null;
    const siblings = tasks.filter(({ statusId }) => statusId === status.id);
    const position = siblings.findIndex(({ id }) => id === task.id);
    const isUnchanged =
      status.id === task.statusId && (siblings[position - 1]?.id ?? null) === afterId;
    if (isUnchanged) return;
    void Haptics.selectionAsync();
    queryClient.setQueryData(taskKeys.project(project.id), placeTask(tasks, task, status, afterId));
    void moveTask(task, status, afterId);
  };

  const overlayStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: '3deg' }],
  }));

  return (
    <View ref={board} style={styles.board} collapsable={false}>
      <ScrollView
        ref={scroller}
        horizontal
        scrollEnabled={drag === null}
        showsHorizontalScrollIndicator={false}
        snapToInterval={stride}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          if (!drag) scrollX.current = nativeEvent.contentOffset.x;
        }}
        contentContainerStyle={styles.columns}
      >
        {statuses.map((status) => (
          <BoardColumn
            key={status.id}
            status={status}
            width={columnWidth}
            tasks={tasks.filter(({ statusId }) => statusId === status.id)}
            draggingId={drag?.task.id ?? null}
            isTarget={targetId === status.id}
            canDrag={canEdit}
            layouts={layouts}
            onStart={start}
            onMove={move}
            onEnd={end}
          />
        ))}
      </ScrollView>
      {drag && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.overlay,
            { width: drag.width, left: -drag.width / 2, top: -30 },
            overlayStyle,
          ]}
        >
          <BoardCardContent task={drag.task} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1 },
  columns: { gap: GAP, padding: GAP },
  overlay: {
    position: 'absolute',
    shadowColor: '#14213D',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});
