import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  ListRow,
  QueryState,
  Screen,
  Section,
} from '@/components/ui';
import { ProjectCard } from '@/features/projects/components/project-card';
import { useProjects } from '@/features/projects/hooks/use-projects';
import { SyncBanner } from '@/features/sync/components/sync-banner';
import { WorkspaceSwitcher } from '@/features/workspaces/components/workspace-switcher';
import { useCan, useCurrentWorkspace } from '@/features/workspaces/hooks/use-workspaces';

function ArchivedProjects({ workspaceId }: { workspaceId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const { data: projects = [] } = useProjects({ archived: true });
  const archived = projects.filter((project) => project.workspaceId === workspaceId);
  if (archived.length === 0) return null;
  return (
    <Section
      title="Đã lưu trữ"
      count={archived.length}
      action={
        <Button
          isCompact
          tone="ghost"
          label={isOpen ? 'Ẩn' : 'Xem'}
          onPress={() => setIsOpen(!isOpen)}
        />
      }
    >
      {isOpen && archived.map((project) => <ProjectCard key={project.id} project={project} />)}
    </Section>
  );
}

export default function ProjectsScreen() {
  const workspace = useCurrentWorkspace();
  const canManage = useCan(workspace?.id, 'ADMIN');
  const query = useProjects();
  return (
    <Screen
      title="Dự án"
      actions={
        canManage && (
          <IconButton
            icon="add"
            size={27}
            label="Tạo dự án"
            onPress={() => router.push('/project/new')}
          />
        )
      }
      onRefresh={query.refetch}
      isRefreshing={query.isRefetching}
    >
      <WorkspaceSwitcher />
      <SyncBanner />
      {workspace && (
        <Card isFlush>
          {!workspace.isPersonal && (
            <ListRow
              hasChevron
              icon="people-outline"
              title="Thành viên và cài đặt nhóm"
              subtitle={`${workspace.memberCount} thành viên`}
              onPress={() => router.push(`/workspace/${workspace.id}`)}
            />
          )}
          <ListRow
            hasChevron
            icon="bar-chart-outline"
            title={workspace.isPersonal ? 'Thống kê của tôi' : 'Thống kê của nhóm'}
            onPress={() =>
              router.push(
                workspace.isPersonal ? '/reports' : `/reports?workspaceId=${workspace.id}`,
              )
            }
          />
          <ListRow
            hasChevron
            icon="copy-outline"
            title="Mẫu dự án và mẫu việc"
            onPress={() => router.push('/templates')}
          />
        </Card>
      )}
      <QueryState query={query}>
        {(projects) => {
          const active = projects.filter(({ workspaceId }) => workspaceId === workspace?.id);
          return (
            <View style={styles.list}>
              {active.length === 0 && (
                <EmptyState
                  icon="grid-outline"
                  title="Nhóm chưa có dự án"
                  message={
                    canManage
                      ? 'Tạo dự án trống hoặc bắt đầu từ một mẫu có sẵn.'
                      : 'Chủ nhóm hoặc quản trị có thể tạo dự án.'
                  }
                  action={
                    canManage
                      ? { label: 'Tạo dự án', onPress: () => router.push('/project/new') }
                      : undefined
                  }
                />
              )}
              {active.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </View>
          );
        }}
      </QueryState>
      {workspace && <ArchivedProjects workspaceId={workspace.id} />}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: 12 } });
