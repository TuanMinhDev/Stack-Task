import type { Task } from '@stack-task/shared';
import { suggestStackOrder } from '@stack-task/shared';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, EmptyState, ProgressBar, Screen, Section, Text } from '@/components/ui';
import { StackList } from '@/features/stack/components/stack-list';
import { SuggestionList } from '@/features/stack/components/suggestion-list';
import { useDayActions, useStack, useSuggestions } from '@/features/stack/hooks/use-stack';
import { messageOf } from '@/lib/api-client';
import { formatLongDay, formatMinutes, todayDate } from '@/lib/format';
import { useCurrentUser } from '@/stores/session-store';
import { showToast } from '@/stores/toast-store';

export default function PlanScreen() {
  const today = todayDate();
  const { dailyCapacityMinutes: capacity } = useCurrentUser();
  const { stack } = useStack();
  const { data: suggestions = [] } = useSuggestions();
  const { plan } = useDayActions(today);
  const [draft, setDraft] = useState<Task[] | null>(null);
  const chosen = draft ?? stack;
  const candidates = useMemo(() => {
    const ids = new Set(chosen.map(({ id }) => id));
    const unique = new Map([...stack, ...suggestions].map((task) => [task.id, task]));
    return suggestStackOrder([...unique.values()], today).filter(({ id }) => !ids.has(id));
  }, [chosen, stack, suggestions, today]);
  const minutes = chosen.reduce((sum, { estimateMinutes }) => sum + (estimateMinutes ?? 0), 0);
  const unknown = chosen.filter(({ estimateMinutes }) => !estimateMinutes).length;
  const excess = minutes - capacity;

  const submit = () =>
    plan.mutate(
      chosen.map(({ id }) => id),
      {
        onSuccess: () => router.replace('/stack'),
        onError: (error) => showToast(messageOf(error), { tone: 'error' }),
      },
    );

  return (
    <Screen
      hasBack
      title="Kế hoạch hôm nay"
      subtitle={formatLongDay(today)}
      footer={
        <Button
          icon="layers-outline"
          label={`Bắt đầu với ${chosen.length} việc`}
          isDisabled={chosen.length === 0}
          isLoading={plan.isPending}
          onPress={submit}
        />
      }
    >
      <Card style={styles.capacity}>
        <View style={styles.row}>
          <Text variant="strong">{formatMinutes(minutes)}</Text>
          <Text color="muted">trên {formatMinutes(capacity)}</Text>
        </View>
        <ProgressBar value={minutes / capacity} color={excess > 0 ? 'danger' : 'primary'} />
        {excess > 0 && (
          <Text variant="small" color="danger">
            Vượt giờ làm {formatMinutes(excess)}. Bỏ bớt vài việc để ngày nhẹ hơn.
          </Text>
        )}
        {unknown > 0 && (
          <Text variant="small" color="muted">
            {unknown} việc chưa có thời gian dự kiến nên chưa được cộng vào.
          </Text>
        )}
      </Card>
      <Section title="Sẽ làm" count={chosen.length}>
        {chosen.length === 0 ? (
          <EmptyState
            icon="add-circle-outline"
            title="Chưa chọn việc nào"
            message="Chọn từ danh sách gợi ý bên dưới."
          />
        ) : (
          <StackList tasks={chosen} onChange={setDraft} />
        )}
      </Section>
      {candidates.length > 0 && (
        <Section title="Gợi ý">
          <SuggestionList tasks={candidates} onAdd={(task) => setDraft([...chosen, task])} />
        </Section>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  capacity: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
});
