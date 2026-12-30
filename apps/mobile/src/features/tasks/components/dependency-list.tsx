import type { Task } from '@stack-task/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Button,
  Card,
  Icon,
  IconButton,
  ListRow,
  Section,
  Sheet,
  TextField,
} from '@/components/ui';
import { foldText } from '@stack-task/shared';
import { callTask } from '../actions';
import { useProjectTasks } from '../hooks/use-tasks';

interface DependencyListProps {
  task: Task;
  canEdit: boolean;
}

function BlockerPicker({ task, onClose }: { task: Task; onClose: () => void }) {
  const [text, setText] = useState('');
  const { data: tasks = [] } = useProjectTasks(task.projectId);
  const used = new Set([task.id, ...task.blockedBy.map(({ id }) => id)]);
  const options = tasks.filter(
    ({ id, title, completedAt }) =>
      !used.has(id) && !completedAt && foldText(title).includes(foldText(text.trim())),
  );
  return (
    <Sheet isOpen title="Phải xong việc nào trước?" onClose={onClose}>
      <TextField placeholder="Tìm việc" value={text} onChangeText={setText} />
      <Card isFlush>
        {options.slice(0, 40).map(({ id, title }) => (
          <ListRow
            key={id}
            title={title}
            onPress={() => {
              onClose();
              void callTask(`/tasks/${task.id}/dependencies`, { blockedById: id });
            }}
          />
        ))}
        {options.length === 0 && <ListRow title="Không có việc phù hợp" tone="muted" />}
      </Card>
    </Sheet>
  );
}

export function DependencyList({ task, canEdit }: DependencyListProps) {
  const [isPicking, setIsPicking] = useState(false);
  if (!canEdit && task.blockedBy.length + task.blocks.length === 0) return null;
  const stateIcon = (isDone: boolean) => (
    <Icon
      name={isDone ? 'checkmark-circle' : 'lock-closed-outline'}
      color={isDone ? 'success' : 'warning'}
    />
  );
  return (
    <Section
      title="Phải chờ"
      action={
        canEdit && (
          <Button
            isCompact
            tone="ghost"
            icon="add"
            label="Thêm"
            onPress={() => setIsPicking(true)}
          />
        )
      }
    >
      {task.blockedBy.length + task.blocks.length > 0 && (
        <Card isFlush>
          {task.blockedBy.map(({ id, title, isDone }) => (
            <ListRow
              key={id}
              title={title}
              subtitle={isDone ? 'Đã xong' : 'Phải xong trước việc này'}
              leading={stateIcon(isDone)}
              onPress={() => router.push(`/task/${id}`)}
              trailing={
                canEdit && (
                  <IconButton
                    icon="close"
                    size={17}
                    color="faint"
                    label={`Bỏ chờ ${title}`}
                    onPress={() =>
                      void callTask(`/tasks/${task.id}/dependencies/${id}`, undefined, 'DELETE')
                    }
                  />
                )
              }
            />
          ))}
          {task.blocks.map(({ id, title }) => (
            <ListRow
              key={id}
              title={title}
              subtitle="Đang chờ việc này"
              icon="hourglass-outline"
              onPress={() => router.push(`/task/${id}`)}
            />
          ))}
        </Card>
      )}
      {isPicking && <BlockerPicker task={task} onClose={() => setIsPicking(false)} />}
    </Section>
  );
}
