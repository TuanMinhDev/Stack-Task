import type { Task } from '@stack-task/shared';
import { Card, Icon, IconButton, ListRow } from '@/components/ui';
import { formatDue } from '@/lib/format';
import { ReasonTag } from './reason-tag';

interface SuggestionListProps {
  tasks: Task[];
  onAdd: (task: Task) => void;
}

export function SuggestionList({ tasks, onAdd }: SuggestionListProps) {
  return (
    <Card isFlush>
      {tasks.map((task) => (
        <ListRow
          key={task.id}
          title={task.title}
          subtitle={formatDue(task) ?? task.projectName}
          leading={<Icon name="albums-outline" tint={task.projectColor} />}
          onPress={() => onAdd(task)}
          trailing={
            <>
              <ReasonTag task={task} />
              <IconButton
                icon="add-circle"
                color="primary"
                label={`Thêm ${task.title} vào chồng`}
                onPress={() => onAdd(task)}
              />
            </>
          }
        />
      ))}
    </Card>
  );
}
