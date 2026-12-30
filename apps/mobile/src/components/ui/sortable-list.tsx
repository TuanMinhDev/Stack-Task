import * as Haptics from 'expo-haptics';
import { type ReactNode, useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from './icon';

interface DragState {
  from: SharedValue<number>;
  to: SharedValue<number>;
  offset: SharedValue<number>;
}

interface SortableRowProps {
  index: number;
  count: number;
  rowHeight: number;
  drag: DragState;
  label: string;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}

const buzz = () => void Haptics.selectionAsync();

function SortableRow({ index, count, rowHeight, drag, label, onMove, children }: SortableRowProps) {
  const { from, to, offset } = drag;
  const pan = usePanGesture({
    minDistance: 3,
    onActivate: () => {
      'worklet';
      from.set(index);
      to.set(index);
      scheduleOnRN(buzz);
    },
    onUpdate: (event) => {
      'worklet';
      offset.set(event.translationY);
      const target = Math.round(index + event.translationY / rowHeight);
      to.set(Math.min(count - 1, Math.max(0, target)));
    },
    onDeactivate: () => {
      'worklet';
      const target = to.value;
      offset.set(
        withTiming((target - index) * rowHeight, { duration: 140 }, () => {
          if (target === index) from.set(-1);
          else scheduleOnRN(onMove, index, target);
        }),
      );
    },
  });
  const style = useAnimatedStyle(() => {
    if (from.value === index) {
      return { zIndex: 2, transform: [{ translateY: offset.value }, { scale: 1.02 }] };
    }
    const isBetween =
      from.value >= 0 &&
      ((index > from.value && index <= to.value) || (index < from.value && index >= to.value));
    const shift = isBetween ? (index > from.value ? -rowHeight : rowHeight) : 0;
    return {
      zIndex: 0,
      transform: [
        { translateY: from.value >= 0 ? withTiming(shift, { duration: 140 }) : 0 },
        { scale: 1 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.row, { height: rowHeight }, style]}>
      <View style={styles.content}>{children}</View>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityLabel={`Đổi thứ tự ${label}`}
          accessibilityActions={[
            { name: 'up', label: 'Lên trên' },
            { name: 'down', label: 'Xuống dưới' },
          ]}
          onAccessibilityAction={({ nativeEvent }) => {
            const target = index + (nativeEvent.actionName === 'up' ? -1 : 1);
            if (target >= 0 && target < count) onMove(index, target);
          }}
          style={styles.handle}
        >
          <Icon name="reorder-three" size={24} color="faint" />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

interface SortableListProps<T> {
  items: T[];
  rowHeight: number;
  keyOf: (item: T) => string;
  labelOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  onReorder: (items: T[]) => void;
}

export function SortableList<T>({
  items,
  rowHeight,
  keyOf,
  labelOf,
  renderItem,
  onReorder,
}: SortableListProps<T>) {
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const offset = useSharedValue(0);
  const order = items.map(keyOf).join();
  useLayoutEffect(() => {
    from.value = -1;
    to.value = -1;
    offset.value = 0;
  }, [order, from, to, offset]);
  const move = (source: number, target: number) => {
    const next = [...items];
    const [item] = next.splice(source, 1);
    if (item !== undefined) next.splice(target, 0, item);
    onReorder(next);
  };
  return (
    <View>
      {items.map((item, index) => (
        <SortableRow
          key={keyOf(item)}
          index={index}
          count={items.length}
          rowHeight={rowHeight}
          drag={{ from, to, offset }}
          label={labelOf(item)}
          onMove={move}
        >
          {renderItem(item, index)}
        </SortableRow>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  content: { flex: 1, minWidth: 0 },
  handle: { width: 44, height: '100%', alignItems: 'center', justifyContent: 'center' },
});
