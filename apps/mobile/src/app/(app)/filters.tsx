import type { SavedFilter, TaskFilterCriteria } from '@stack-task/shared';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  EmptyState,
  QueryState,
  Screen,
  Section,
  Sheet,
  TextField,
} from '@/components/ui';
import { CriteriaPicker } from '@/features/filters/components/criteria-picker';
import {
  useFilterActions,
  useFilteredTasks,
  useSavedFilters,
} from '@/features/filters/use-filters';
import { BulkBar } from '@/features/tasks/components/bulk-bar';
import { TaskRow } from '@/features/tasks/components/task-row';
import { useCurrentWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

export default function FiltersScreen() {
  const workspace = useCurrentWorkspace();
  const { data: saved = [] } = useSavedFilters(workspace?.id);
  const { save, remove } = useFilterActions();
  const [criteria, setCriteria] = useState<TaskFilterCriteria>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const tasks = useFilteredTasks(workspace?.id, criteria);
  const hasCriteria = Object.values(criteria).some(Boolean);
  if (!workspace) return null;

  const change = (next: TaskFilterCriteria) => {
    setCriteria(next);
    setActiveId(null);
  };
  const apply = (filter: SavedFilter) => {
    const isActive = filter.id === activeId;
    setCriteria(isActive ? {} : filter.criteria);
    setActiveId(isActive ? null : filter.id);
  };
  const submit = () =>
    save.mutate(
      { workspaceId: workspace.id, name: name!.trim(), criteria },
      {
        onSuccess: ({ id }) => {
          setName(null);
          setActiveId(id);
          showToast('Đã lưu bộ lọc');
        },
      },
    );
  const confirmRemove = () =>
    showAlert('Xóa bộ lọc?', 'Công việc không bị ảnh hưởng.', [
      { text: 'Giữ lại', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => remove.mutate(activeId!, { onSuccess: () => change({}) }),
      },
    ]);

  return (
    <View style={styles.screen}>
      <Screen
        hasBack
        title="Bộ lọc"
        subtitle={workspace.name}
        actions={
          activeId ? (
            <Button isCompact tone="ghost" label="Xóa" onPress={confirmRemove} />
          ) : (
            hasCriteria && (
              <Button isCompact tone="soft" label="Lưu bộ lọc" onPress={() => setName('')} />
            )
          )
        }
      >
        {saved.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.saved}
          >
            {saved.map((filter) => (
              <Chip
                key={filter.id}
                icon="funnel-outline"
                label={filter.name}
                isActive={filter.id === activeId}
                onPress={() => apply(filter)}
              />
            ))}
          </ScrollView>
        )}
        <CriteriaPicker workspaceId={workspace.id} value={criteria} onChange={change} />
        <QueryState query={tasks}>
          {(rows) => (
            <Section title="Kết quả" count={rows.length}>
              {rows.length === 0 && (
                <EmptyState icon="funnel-outline" title="Không có việc nào khớp" />
              )}
              {rows.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </Section>
          )}
        </QueryState>
        <Sheet
          isOpen={name !== null}
          title="Lưu bộ lọc"
          onClose={() => setName(null)}
          footer={
            <Button
              label="Lưu"
              isDisabled={!name?.trim()}
              isLoading={save.isPending}
              onPress={submit}
            />
          }
        >
          <TextField
            autoFocus
            label="Tên bộ lọc"
            placeholder="Ví dụ: Việc gấp của tôi"
            value={name ?? ''}
            onChangeText={setName}
            maxLength={80}
            error={save.error && messageOf(save.error)}
          />
        </Sheet>
      </Screen>
      <BulkBar tasks={tasks.data ?? []} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 }, saved: { gap: 8 } });
