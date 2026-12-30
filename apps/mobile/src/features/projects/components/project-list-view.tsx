import type { Project, Task } from '@stack-task/shared';
import { useState } from 'react';
import { Button, Section } from '@/components/ui';
import { TaskRow } from '@/features/tasks/components/task-row';

const SHOWN_DONE = 5;

export function ProjectListView({ project, tasks }: { project: Project; tasks: Task[] }) {
  const [showsAll, setShowsAll] = useState(false);
  return (
    <>
      {project.statuses.map((status) => {
        const inStatus = tasks.filter(({ statusId }) => statusId === status.id);
        const isDone = status.category === 'DONE';
        const ordered = isDone
          ? [...inStatus].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
          : inStatus;
        const shown = isDone && !showsAll ? ordered.slice(0, SHOWN_DONE) : ordered;
        if (ordered.length === 0) return null;
        return (
          <Section key={status.id} title={status.name} count={ordered.length}>
            {shown.map((task) => (
              <TaskRow key={task.id} task={task} hasProject={false} />
            ))}
            {shown.length < ordered.length && (
              <Button
                isCompact
                tone="ghost"
                label={`Xem thêm ${ordered.length - shown.length} việc đã xong`}
                onPress={() => setShowsAll(true)}
              />
            )}
          </Section>
        );
      })}
    </>
  );
}
