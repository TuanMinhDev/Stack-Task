import type { Task } from '@stack-task/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ProgressBar, Section, Text } from '@/components/ui';
import { saveTime, startFocus } from '@/features/focus/use-focus';
import { formatMinutes, formatSeconds } from '@/lib/format';
import { EstimateSheet } from './estimate-sheet';

export function TimeSection({ task, canEdit }: { task: Task; canEdit: boolean }) {
  const [isAdding, setIsAdding] = useState(false);
  const minutes = task.trackedSeconds / 60;
  const estimate = task.estimateMinutes;
  if (!canEdit && minutes === 0) return null;
  const focus = async () => {
    await startFocus(task);
    router.push('/focus');
  };
  const add = (value: number | null) => {
    if (!value) return;
    const seconds = value * 60;
    void saveTime(task, { kind: 'MANUAL', startedAt: Date.now() - seconds * 1000, seconds });
  };
  return (
    <Section title="Thời gian">
      {(minutes > 0 || estimate) && (
        <View style={styles.progress}>
          <Text color="muted">
            {minutes > 0 ? `Đã làm ${formatSeconds(task.trackedSeconds)}` : 'Chưa ghi giờ'}
            {estimate ? `, dự kiến ${formatMinutes(estimate)}` : ''}
          </Text>
          {estimate && (
            <ProgressBar
              value={minutes / estimate}
              color={minutes > estimate ? 'warning' : 'primary'}
            />
          )}
        </View>
      )}
      {canEdit && (
        <View style={styles.row}>
          <Button
            tone="soft"
            icon="timer-outline"
            label="Tập trung"
            style={styles.grow}
            onPress={() => void focus()}
          />
          <Button
            tone="soft"
            icon="create-outline"
            label="Ghi giờ"
            style={styles.grow}
            onPress={() => setIsAdding(true)}
          />
        </View>
      )}
      <EstimateSheet
        isOpen={isAdding}
        title="Bạn vừa làm bao lâu?"
        value={null}
        onChange={add}
        onClose={() => setIsAdding(false)}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  progress: { gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
});
