import type { Subtask, Task } from '@stack-task/shared';
import { createId } from '@/lib/id';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Card,
  Checkbox,
  IconButton,
  ProgressBar,
  Section,
  SortableList,
  Text,
  TextField,
} from '@/components/ui';
import { changeSubtasks } from '../actions';

const ROW_HEIGHT = 50;

interface SubtaskListProps {
  task: Task;
  canEdit: boolean;
}

export function SubtaskList({ task, canEdit }: SubtaskListProps) {
  const [title, setTitle] = useState('');
  const { subtasks } = task;
  const done = subtasks.filter(({ isDone }) => isDone).length;

  const add = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const subtask = { id: createId(), title: trimmed, isDone: false, position: subtasks.length };
    setTitle('');
    void changeSubtasks(task, [...subtasks, subtask], {
      method: 'POST',
      path: '',
      body: { id: subtask.id, title: trimmed },
    });
  };
  const toggle = ({ id, isDone }: Subtask) =>
    void changeSubtasks(
      task,
      subtasks.map((item) => (item.id === id ? { ...item, isDone: !isDone } : item)),
      { method: 'PATCH', path: `/${id}`, body: { isDone: !isDone } },
    );
  const remove = (id: string) =>
    void changeSubtasks(
      task,
      subtasks.filter((item) => item.id !== id),
      { method: 'DELETE', path: `/${id}` },
    );
  const reorder = (next: Subtask[]) =>
    void changeSubtasks(task, next, {
      method: 'PUT',
      path: '/order',
      body: { ids: next.map(({ id }) => id) },
    });

  if (!canEdit && subtasks.length === 0) return null;
  return (
    <Section title="Việc con" count={subtasks.length || undefined}>
      {subtasks.length > 0 && <ProgressBar value={done / subtasks.length} color="success" />}
      {subtasks.length > 0 && (
        <Card isFlush>
          <SortableList
            items={subtasks}
            rowHeight={ROW_HEIGHT}
            keyOf={({ id }) => id}
            labelOf={(item) => item.title}
            onReorder={reorder}
            renderItem={(subtask) => (
              <View style={styles.row}>
                <Checkbox
                  size={21}
                  isChecked={subtask.isDone}
                  isDisabled={!canEdit}
                  label={subtask.title}
                  onPress={() => toggle(subtask)}
                />
                <Text
                  numberOfLines={2}
                  color={subtask.isDone ? 'muted' : 'ink'}
                  style={[styles.title, subtask.isDone && styles.done]}
                >
                  {subtask.title}
                </Text>
                {canEdit && (
                  <IconButton
                    icon="close"
                    size={17}
                    color="faint"
                    label={`Xóa ${subtask.title}`}
                    onPress={() => remove(subtask.id)}
                  />
                )}
              </View>
            )}
          />
        </Card>
      )}
      {canEdit && (
        <TextField
          placeholder="Thêm việc con"
          value={title}
          onChangeText={setTitle}
          maxLength={255}
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={add}
          onBlur={add}
        />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingLeft: 14 },
  title: { flex: 1 },
  done: { textDecorationLine: 'line-through' },
});
