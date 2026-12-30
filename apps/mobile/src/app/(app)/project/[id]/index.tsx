import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, IconButton, QueryState, Screen, Segmented } from '@/components/ui';
import { ProjectBoardView } from '@/features/projects/components/project-board-view';
import { ProjectCalendarView } from '@/features/projects/components/project-calendar-view';
import { ProjectListView } from '@/features/projects/components/project-list-view';
import { useProject } from '@/features/projects/hooks/use-projects';
import { AddTaskButton } from '@/features/tasks/components/add-task-button';
import { BulkBar } from '@/features/tasks/components/bulk-bar';
import { useProjectTasks } from '@/features/tasks/hooks/use-tasks';
import { useCan } from '@/features/workspaces/hooks/use-workspaces';

type View3 = 'list' | 'board' | 'calendar';

const VIEWS: { value: View3; label: string }[] = [
  { value: 'list', label: 'Danh sách' },
  { value: 'board', label: 'Bảng' },
  { value: 'calendar', label: 'Lịch' },
];

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: project, ...projectQuery } = useProject(id);
  const tasksQuery = useProjectTasks(id);
  const [view, setView] = useState<View3>('list');
  const canEdit = useCan(project?.workspaceId, 'MEMBER');
  const canManage = useCan(project?.workspaceId, 'ADMIN');
  const tasks = tasksQuery.data ?? [];
  if (!project) {
    return (
      <Screen hasBack title="Dự án">
        <QueryState
          query={{ ...projectQuery, data: project } as Parameters<typeof QueryState>[0]['query']}
        >
          {() => null}
        </QueryState>
      </Screen>
    );
  }
  const switcher = <Segmented options={VIEWS} value={view} onChange={setView} />;
  return (
    <View style={styles.screen}>
      <Screen
        hasBack
        title={project.name}
        subtitle={project.description || undefined}
        isScrollable={view !== 'board'}
        onRefresh={tasksQuery.refetch}
        isRefreshing={tasksQuery.isRefetching}
        actions={
          canManage && (
            <IconButton
              icon="settings-outline"
              label="Cài đặt dự án"
              onPress={() => router.push(`/project/${id}/settings`)}
            />
          )
        }
      >
        {view === 'board' ? (
          <>
            <View style={styles.switcher}>{switcher}</View>
            <ProjectBoardView project={project} tasks={tasks} canEdit={canEdit} />
          </>
        ) : (
          <>
            {switcher}
            <QueryState query={tasksQuery}>
              {(data) =>
                view === 'calendar' ? (
                  <ProjectCalendarView tasks={data} />
                ) : data.length === 0 ? (
                  <EmptyState
                    icon="add-circle-outline"
                    title="Dự án chưa có việc"
                    message={canEdit ? 'Bấm dấu cộng để thêm việc đầu tiên.' : undefined}
                  />
                ) : (
                  <ProjectListView project={project} tasks={data} />
                )
              }
            </QueryState>
            <View style={styles.spacer} />
          </>
        )}
      </Screen>
      {canEdit && <AddTaskButton projectId={id} />}
      <BulkBar tasks={tasks} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  switcher: { paddingHorizontal: 16, paddingBottom: 2 },
  spacer: { height: 60 },
});
