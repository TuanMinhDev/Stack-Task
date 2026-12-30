import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Button, Icon, IconButton, ListRow, Sheet, Text, goBack } from '@/components/ui';
import {
  pauseFocus,
  resumeFocus,
  startFocus,
  startPhase,
  stopFocus,
  useRemainingSeconds,
} from '@/features/focus/use-focus';
import { useMyTasks } from '@/features/tasks/hooks/use-tasks';
import { formatClock, formatDue } from '@/lib/format';
import { useFocusStore } from '@/stores/focus-store';
import { usePreferences } from '@/stores/preferences-store';
import { createStyles, useColors } from '@/theme';

const SIZE = 268;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

function Dial({ remaining, total }: { remaining: number; total: number }) {
  const styles = useStyles();
  const colors = useColors();
  const ring = { cx: SIZE / 2, cy: SIZE / 2, r: RADIUS, strokeWidth: STROKE, fill: 'none' };
  return (
    <View style={styles.dial}>
      <Svg width={SIZE} height={SIZE} style={styles.ring}>
        <Circle {...ring} stroke={colors.heroSoft} />
        <Circle
          {...ring}
          stroke={colors.accent}
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - Math.min(1, remaining / total))}
        />
      </Svg>
      <Text
        accessibilityRole="timer"
        maxFontSizeMultiplier={1}
        color="onHero"
        variant="display"
        style={styles.clock}
      >
        {formatClock(remaining)}
      </Text>
    </View>
  );
}

function TaskPicker({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { data: tasks = [] } = useMyTasks();
  const open = tasks
    .filter(({ completedAt }) => !completedAt)
    .sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'));
  return (
    <Sheet isOpen={isOpen} title="Tập trung vào việc nào?" onClose={onClose}>
      {open.length === 0 && <Text color="muted">Bạn chưa có việc nào đang mở.</Text>}
      {open.map((task) => (
        <ListRow
          key={task.id}
          title={task.title}
          subtitle={formatDue(task) ?? task.projectName}
          onPress={() => {
            onClose();
            void startFocus(task);
          }}
        />
      ))}
    </Sheet>
  );
}

export default function FocusScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { taskId, taskTitle, phase, endsAt, pausedSeconds, rounds } = useFocusStore();
  const { focusMinutes, breakMinutes } = usePreferences();
  const remaining = useRemainingSeconds();
  const [isPicking, setIsPicking] = useState(false);
  const total = (phase === 'FOCUS' ? focusMinutes : breakMinutes) * 60;
  const isRunning = endsAt !== null;
  const isPaused = pausedSeconds !== null;
  const start = () => (taskId ? startPhase(phase) : setIsPicking(true));
  return (
    <View
      style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}
    >
      <View style={styles.header}>
        <IconButton icon="chevron-down" color="onHero" label="Thu nhỏ" onPress={goBack} />
        <Text variant="label" color="onHero">
          {rounds > 0
            ? `Đã xong ${rounds} phiên`
            : `${focusMinutes} phút làm, ${breakMinutes} phút nghỉ`}
        </Text>
        <IconButton
          icon="options-outline"
          color="onHero"
          label="Chỉnh thời gian"
          onPress={() => router.push('/preferences')}
        />
      </View>
      <View style={styles.body}>
        <Text variant="title" color="onHero">
          {phase === 'FOCUS' ? 'Tập trung' : 'Nghỉ một chút'}
        </Text>
        <Dial remaining={remaining ?? total} total={total} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={taskId ? `Đang làm ${taskTitle}, bấm để đổi việc` : 'Chọn việc'}
          onPress={() => setIsPicking(true)}
          style={styles.task}
        >
          <Text variant="heading" color="onHero" numberOfLines={2} style={styles.title}>
            {taskId ? taskTitle : 'Chọn việc để bắt đầu'}
          </Text>
          <Icon name="chevron-forward" size={18} color="onHero" />
        </Pressable>
      </View>
      <View style={styles.actions}>
        {isRunning ? (
          <Button tone="accent" icon="pause" label="Tạm dừng" onPress={pauseFocus} />
        ) : (
          <Button
            tone="accent"
            icon="play"
            label={isPaused ? 'Tiếp tục' : phase === 'BREAK' ? 'Bắt đầu nghỉ' : 'Bắt đầu tập trung'}
            onPress={isPaused ? resumeFocus : start}
          />
        )}
        {phase === 'BREAK' && (
          <Button tone="soft" label="Bỏ qua giờ nghỉ" onPress={() => startPhase('FOCUS')} />
        )}
        {taskId && (
          <Pressable accessibilityRole="button" onPress={stopFocus} style={styles.stop}>
            <Text variant="strong" color="onHero">
              Kết thúc và lưu giờ
            </Text>
          </Pressable>
        )}
      </View>
      <TaskPicker isOpen={isPicking} onClose={() => setIsPicking(false)} />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.hero, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  dial: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  clock: { fontSize: 58, lineHeight: 72, fontVariant: ['tabular-nums'] },
  task: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, maxWidth: 420 },
  title: { flexShrink: 1, textAlign: 'center' },
  actions: { gap: 10, width: '100%', maxWidth: 420, alignSelf: 'center' },
  stop: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
}));
