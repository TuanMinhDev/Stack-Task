import type { Task } from '@stack-task/shared';
import * as Haptics from 'expo-haptics';
import { View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '@/components/ui';
import { createStyles, radius } from '@/theme';
import { StackCard } from './stack-card';

const VISIBLE = 3;
const PEEK = 14;
const CARD_HEIGHT = 330;
const FLY_MS = 200;

export type SwipeResult = 'DONE' | 'LATER';

interface TopCardProps {
  task: Task;
  offset: SharedValue<number>;
  onSwipe: (task: Task, result: SwipeResult) => void;
}

function TopCard({ task, offset, onSwipe }: TopCardProps) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const threshold = Math.min(130, width * 0.28);
  const finish = (result: SwipeResult) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSwipe(task, result);
  };
  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (event) => {
      'worklet';
      offset.set(event.translationX);
    },
    onDeactivate: (event) => {
      'worklet';
      const projected = event.translationX + event.velocityX * 0.12;
      if (Math.abs(projected) < threshold) {
        offset.set(withSpring(0, { damping: 18, stiffness: 180 }));
        return;
      }
      const direction = projected > 0 ? 1 : -1;
      offset.set(
        withTiming(direction * width * 1.2, { duration: FLY_MS }, (isFinished) => {
          if (isFinished) scheduleOnRN(finish, direction > 0 ? 'DONE' : 'LATER');
        }),
      );
    },
  });
  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offset.value },
      { rotate: `${interpolate(offset.value, [-width, width], [-9, 9])}deg` },
    ],
  }));
  const doneStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [20, threshold], [0, 1], 'clamp'),
  }));
  const laterStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [-threshold, -20], [1, 0], 'clamp'),
  }));
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <Animated.View
        style={[styles.card, styles.top, cardStyle]}
        accessibilityActions={[
          { name: 'done', label: 'Xong' },
          { name: 'later', label: 'Để sau' },
        ]}
        onAccessibilityAction={({ nativeEvent }) =>
          onSwipe(task, nativeEvent.actionName === 'done' ? 'DONE' : 'LATER')
        }
      >
        <StackCard task={task} />
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.done, doneStyle]}>
          <Text variant="heading" color="onAccent">
            Xong
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.stamp, styles.later, laterStyle]}>
          <Text variant="heading" color="onHero">
            Để sau
          </Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function CardBehind({ depth, offset }: { depth: number; offset: SharedValue<number> }) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.abs(offset.value) / (width * 0.6));
    const level = depth - progress;
    return { transform: [{ translateY: level * PEEK }, { scale: 1 - level * 0.05 }] };
  });
  return <Animated.View style={[styles.card, { zIndex: -depth }, style]} />;
}

interface StackDeckProps {
  tasks: Task[];
  onSwipe: (task: Task, result: SwipeResult) => void;
}

function DeckTop(props: Omit<TopCardProps, 'offset'> & { count: number }) {
  const offset = useSharedValue(0);
  const behind = Math.min(VISIBLE, props.count) - 1;
  return (
    <>
      {Array.from({ length: behind }, (_, index) => (
        <CardBehind key={index} depth={behind - index} offset={offset} />
      ))}
      <TopCard {...props} offset={offset} />
    </>
  );
}

export function StackDeck({ tasks, onSwipe }: StackDeckProps) {
  const styles = useStyles();
  const [top] = tasks;
  if (!top) return null;
  return (
    <View style={styles.deck}>
      <DeckTop
        key={`${top.id}-${tasks.length}`}
        task={top}
        count={tasks.length}
        onSwipe={onSwipe}
      />
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  deck: { height: CARD_HEIGHT + PEEK * (VISIBLE - 1) + 6 },
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: CARD_HEIGHT,
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  top: { zIndex: 1 },
  stamp: {
    position: 'absolute',
    top: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.medium,
  },
  done: { right: 18, backgroundColor: colors.accent },
  later: { right: 18, backgroundColor: colors.heroSoft },
}));
