import { suggestStackOrder } from '@stack-task/shared';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, EmptyState, QueryState, Screen, Section, Text } from '@/components/ui';
import { StackDeck, type SwipeResult } from '@/features/stack/components/stack-deck';
import { StackList } from '@/features/stack/components/stack-list';
import { SuggestionList } from '@/features/stack/components/suggestion-list';
import { saveStack, useStack, useSuggestions } from '@/features/stack/hooks/use-stack';
import { SyncBanner } from '@/features/sync/components/sync-banner';
import { completeTask } from '@/features/tasks/actions';
import { AddTaskButton } from '@/features/tasks/components/add-task-button';
import { formatMinutes, todayDate } from '@/lib/format';
import { showToast } from '@/stores/toast-store';
import type { Task } from '@stack-task/shared';

const SHOWN_SUGGESTIONS = 6;

export default function StackScreen() {
  const query = useStack();
  const suggestions = useSuggestions();
  const { stack } = query;
  const inStack = new Set(stack.map(({ id }) => id));
  const suggested = (suggestions.data ?? []).filter(({ id }) => !inStack.has(id));
  const minutes = stack.reduce((sum, { estimateMinutes }) => sum + (estimateMinutes ?? 0), 0);
  const [, ...rest] = stack;

  const swipe = (task: Task, result: SwipeResult) => {
    if (result === 'DONE') return void completeTask(task);
    void saveStack([...stack.filter(({ id }) => id !== task.id), task]);
    if (stack.length === 1) showToast('Chồng chỉ còn việc này');
  };
  const sort = () => {
    void saveStack(suggestStackOrder(stack, todayDate()));
    showToast('Đã xếp theo hạn, ưu tiên và việc có người chờ');
  };

  return (
    <View style={styles.screen}>
      <Screen
        title="Chồng việc"
        subtitle={
          stack.length > 0
            ? `${stack.length} việc${minutes > 0 ? `, khoảng ${formatMinutes(minutes)}` : ''}`
            : undefined
        }
        onRefresh={() => Promise.all([query.refetch(), suggestions.refetch()])}
        isRefreshing={query.isRefetching}
      >
        <SyncBanner />
        <QueryState query={query}>
          {() =>
            stack.length === 0 ? (
              <EmptyState
                icon="layers-outline"
                title="Chồng việc đang trống"
                message="Chọn vài việc cho hôm nay. Chồng chỉ hiện việc trên cùng để bạn làm từng việc một."
                action={{ label: 'Lên kế hoạch ngày', onPress: () => router.push('/plan') }}
              />
            ) : (
              <>
                <StackDeck tasks={stack} onSwipe={swipe} />
                <Text variant="small" color="muted" align="center">
                  Vuốt phải là xong, vuốt trái để làm sau
                </Text>
              </>
            )
          }
        </QueryState>
        {rest.length > 0 && (
          <Section
            title="Tiếp theo"
            count={rest.length}
            action={
              <Button
                isCompact
                tone="ghost"
                icon="sparkles-outline"
                label="Tự xếp"
                onPress={sort}
              />
            }
          >
            <StackList
              tasks={rest}
              startIndex={2}
              onChange={(tasks) => void saveStack([stack[0]!, ...tasks])}
            />
          </Section>
        )}
        {suggested.length > 0 && (
          <Section title="Gợi ý thêm">
            <SuggestionList
              tasks={suggested.slice(0, SHOWN_SUGGESTIONS)}
              onAdd={(task) => void saveStack([...stack, task])}
            />
          </Section>
        )}
        <View style={styles.spacer} />
      </Screen>
      <AddTaskButton />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 }, spacer: { height: 50 } });
