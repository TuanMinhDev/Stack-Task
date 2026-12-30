import { addDays } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  Icon,
  ListRow,
  QueryState,
  Screen,
  Section,
  Text,
  TextField,
  goBack,
} from '@/components/ui';
import { useDay, useDayActions } from '@/features/stack/hooks/use-stack';
import { runBulk } from '@/features/tasks/actions';
import { messageOf } from '@/lib/api-client';
import { formatDue, formatLongDay, formatSeconds, todayDate } from '@/lib/format';
import { showToast } from '@/stores/toast-store';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card style={styles.stat}>
      <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="small" color="muted">
        {label}
      </Text>
    </Card>
  );
}

export default function ReviewScreen() {
  const today = todayDate();
  const query = useDay(today);
  const { review } = useDayActions(today);
  const [reflection, setReflection] = useState<string | null>(null);
  const saved = query.data?.plan.reflection ?? '';
  const submit = () =>
    review.mutate(reflection ?? saved, {
      onSuccess: () => {
        showToast('Đã lưu tổng kết');
        goBack();
      },
      onError: (error) => showToast(messageOf(error), { tone: 'error' }),
    });
  return (
    <Screen
      hasBack
      title="Tổng kết ngày"
      subtitle={formatLongDay(today)}
      footer={<Button label="Kết thúc ngày" isLoading={review.isPending} onPress={submit} />}
    >
      <QueryState query={query}>
        {({ plan, completed, remaining, focusSeconds }) => (
          <>
            <View style={styles.stats}>
              <Stat value={String(completed.length)} label="việc đã xong" />
              <Stat
                value={focusSeconds > 0 ? formatSeconds(focusSeconds) : '0 phút'}
                label="tập trung"
              />
              <Stat value={String(plan.plannedCount)} label="việc đã lên kế hoạch" />
            </View>
            <Section title="Đã xong" count={completed.length}>
              {completed.length === 0 ? (
                <EmptyState icon="cafe-outline" title="Hôm nay chưa xong việc nào" />
              ) : (
                <Card isFlush>
                  {completed.map((task) => (
                    <ListRow
                      key={task.id}
                      title={task.title}
                      subtitle={task.projectName}
                      leading={<Icon name="checkmark-circle" color="success" />}
                    />
                  ))}
                </Card>
              )}
            </Section>
            {remaining.length > 0 && (
              <Section
                title="Còn trong chồng"
                count={remaining.length}
                action={
                  <Button
                    isCompact
                    tone="soft"
                    icon="arrow-forward"
                    label="Dời sang mai"
                    onPress={() =>
                      void runBulk(
                        remaining,
                        { type: 'UPDATE', changes: { dueDate: addDays(today, 1) } },
                        `Đã dời ${remaining.length} việc sang mai`,
                      )
                    }
                  />
                }
              >
                <Card isFlush>
                  {remaining.map((task) => (
                    <ListRow
                      key={task.id}
                      title={task.title}
                      subtitle={formatDue(task) ?? 'Chưa có hạn'}
                    />
                  ))}
                </Card>
              </Section>
            )}
            <TextField
              label="Ghi lại một điều cho ngày mai"
              placeholder="Hôm nay điều gì giúp bạn làm tốt, điều gì cản trở?"
              multiline
              maxLength={1000}
              value={reflection ?? saved}
              onChangeText={setReflection}
            />
          </>
        )}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 12 },
});
