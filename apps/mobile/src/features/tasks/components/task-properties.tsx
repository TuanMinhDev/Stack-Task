import type { Task } from '@stack-task/shared';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, Card, Icon, ListRow, Text } from '@/components/ui';
import { useProject } from '@/features/projects/hooks/use-projects';
import { formatDue, formatMinutes, formatRecurrence, formatSeconds, isOverdue } from '@/lib/format';
import { editTask } from '../actions';
import { PRIORITY_META } from '../meta';
import { DateSheet } from './date-sheet';
import { EstimateSheet } from './estimate-sheet';
import { LabelDot, LabelSheet } from './label-sheet';
import { OptionSheet } from './option-sheet';
import { PeopleSheet } from './people-sheet';
import { PrioritySheet } from './priority-sheet';
import { ProjectSheet } from './project-sheet';

type Field = 'status' | 'people' | 'date' | 'priority' | 'label' | 'estimate' | 'project' | null;

interface TaskPropertiesProps {
  task: Task;
  canEdit: boolean;
}

export function TaskProperties({ task, canEdit }: TaskPropertiesProps) {
  const [field, setField] = useState<Field>(null);
  const { data: project } = useProject(task.projectId);
  const close = () => setField(null);
  const status = project?.statuses.find(({ id }) => id === task.statusId);
  const row = (
    key: Exclude<Field, null>,
    title: string,
    icon: Parameters<typeof ListRow>[0]['icon'],
    value: ReactNode,
  ) => (
    <ListRow
      icon={icon}
      title={title}
      onPress={canEdit ? () => setField(key) : undefined}
      trailing={typeof value === 'string' ? <Text color="muted">{value}</Text> : value}
    />
  );

  return (
    <>
      <Card isFlush>
        {row(
          'status',
          'Trạng thái',
          'ellipse-outline',
          <View style={styles.value}>
            <LabelDot color={status?.color ?? '#74809A'} />
            <Text variant="strong">{status?.name ?? ''}</Text>
          </View>,
        )}
        {row(
          'people',
          'Người làm',
          'person-outline',
          task.assignee ? (
            <View style={styles.value}>
              <Avatar user={task.assignee} size={24} />
              <Text>{task.assignee.name}</Text>
            </View>
          ) : (
            'Chưa giao'
          ),
        )}
        {row(
          'date',
          'Hạn',
          'calendar-outline',
          <View style={styles.date}>
            <Text color={isOverdue(task) ? 'danger' : 'muted'}>{formatDue(task) ?? 'Chưa có'}</Text>
            {task.recurrence && (
              <Text variant="small" color="muted">
                {formatRecurrence(task.recurrence)}
              </Text>
            )}
          </View>,
        )}
        {row(
          'priority',
          'Ưu tiên',
          'flag-outline',
          <View style={styles.value}>
            <Icon name="flag" size={16} color={PRIORITY_META[task.priority].color} />
            <Text>{PRIORITY_META[task.priority].label}</Text>
          </View>,
        )}
        {row(
          'label',
          'Nhãn',
          'pricetag-outline',
          task.labels.length === 0 ? (
            'Chưa có'
          ) : (
            <View style={styles.labels}>
              {task.labels.map((label) => (
                <View key={label.id} style={styles.value}>
                  <LabelDot color={label.color} />
                  <Text variant="small">{label.name}</Text>
                </View>
              ))}
            </View>
          ),
        )}
        {row(
          'estimate',
          'Dự kiến',
          'hourglass-outline',
          <View style={styles.date}>
            <Text color="muted">
              {task.estimateMinutes ? formatMinutes(task.estimateMinutes) : 'Chưa có'}
            </Text>
            {task.trackedSeconds > 0 && (
              <Text variant="small" color="muted">
                đã làm {formatSeconds(task.trackedSeconds)}
              </Text>
            )}
          </View>,
        )}
        {row('project', 'Dự án', 'grid-outline', task.projectName)}
      </Card>
      <OptionSheet
        isOpen={field === 'status'}
        title="Trạng thái"
        selected={[task.statusId]}
        options={(project?.statuses ?? []).map(({ id, name, color }) => ({
          value: id,
          label: name,
          leading: <LabelDot color={color} />,
        }))}
        onSelect={(id) => {
          const next = project?.statuses.find((item) => item.id === id);
          if (next && id !== task.statusId) void editTask(task, { status: next });
        }}
        onClose={close}
      />
      <PeopleSheet
        isOpen={field === 'people'}
        workspaceId={task.workspaceId}
        selectedId={task.assignee?.id}
        onSelect={(assignee) => void editTask(task, { assignee })}
        onClose={close}
      />
      <DateSheet
        isOpen={field === 'date'}
        value={task}
        onChange={({ dueDate, dueTime, recurrence }) =>
          void editTask(task, { dueDate, dueTime, recurrence })
        }
        onClose={close}
      />
      <PrioritySheet
        isOpen={field === 'priority'}
        value={task.priority}
        onChange={(priority) => void editTask(task, { priority })}
        onClose={close}
      />
      <LabelSheet
        isOpen={field === 'label'}
        workspaceId={task.workspaceId}
        selected={task.labels}
        onChange={(labels) => void editTask(task, { labels })}
        onClose={close}
      />
      <EstimateSheet
        isOpen={field === 'estimate'}
        value={task.estimateMinutes}
        onChange={(estimateMinutes) => void editTask(task, { estimateMinutes })}
        onClose={close}
      />
      <ProjectSheet
        isOpen={field === 'project'}
        selectedId={task.projectId}
        onSelect={(next) => {
          if (next.id !== task.projectId) void editTask(task, { project: next });
        }}
        onClose={close}
      />
    </>
  );
}

const styles = StyleSheet.create({
  value: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  date: { alignItems: 'flex-end' },
  labels: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-end',
    maxWidth: 190,
  },
});
