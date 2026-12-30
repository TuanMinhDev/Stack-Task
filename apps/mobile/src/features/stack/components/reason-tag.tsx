import { type Task, stackReason } from '@stack-task/shared';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { todayDate } from '@/lib/format';
import { radius, useColors } from '@/theme';
import { REASON_META } from '../reasons';

export function ReasonTag({ task }: { task: Task }) {
  const colors = useColors();
  const reason = stackReason(task, todayDate());
  if (!reason) return null;
  const { label, background, color } = REASON_META[reason];
  return (
    <View style={[styles.tag, { backgroundColor: colors[background] }]}>
      <Text variant="label" color={color}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.small,
  },
});
