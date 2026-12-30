import type { Project } from '@stack-task/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Card, ListRow, QueryState, Screen, Section, goBack } from '@/components/ui';
import { ProjectForm } from '@/features/projects/components/project-form';
import { StatusEditor } from '@/features/projects/components/status-editor';
import {
  type ProjectInput,
  useProject,
  useProjectActions,
} from '@/features/projects/hooks/use-projects';
import { SaveTemplateSheet } from '@/features/templates/components/save-template-sheet';
import { useWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

function ProjectSettings({ project }: { project: Project }) {
  const workspace = useWorkspace(project.workspaceId);
  const { update, remove } = useProjectActions(project.id);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const { name, description, color, icon, requiresReview } = project;
  const [value, setValue] = useState<ProjectInput>({
    ...{ name, description, color, icon, requiresReview },
  });
  const onError = (error: Error) => showToast(messageOf(error), { tone: 'error' });
  const isArchived = project.archivedAt !== null;

  const save = () =>
    update.mutate(value, {
      onSuccess: () => {
        showToast('Đã lưu dự án');
        goBack();
      },
      onError,
    });
  const toggleArchive = () =>
    update.mutate(
      { isArchived: !isArchived },
      {
        onSuccess: () => showToast(isArchived ? 'Đã mở lại dự án' : 'Đã lưu trữ dự án'),
        onError,
      },
    );
  const confirmRemove = () =>
    showAlert('Xóa dự án?', `Xóa vĩnh viễn ${project.totalTasks} việc trong “${name}”.`, [
      { text: 'Giữ lại', style: 'cancel' },
      {
        text: 'Xóa dự án',
        style: 'destructive',
        onPress: () =>
          remove.mutate(undefined, { onSuccess: () => router.dismissTo('/projects'), onError }),
      },
    ]);

  return (
    <Screen
      hasBack
      title="Cài đặt dự án"
      footer={
        <Button
          label="Lưu dự án"
          isDisabled={!value.name.trim()}
          isLoading={update.isPending}
          onPress={save}
        />
      }
    >
      <ProjectForm value={value} isPersonal={workspace?.isPersonal ?? true} onChange={setValue} />
      <StatusEditor project={project} />
      <Section title="Khác">
        <Card isFlush>
          <ListRow
            icon="copy-outline"
            title="Lưu thành mẫu"
            onPress={() => setIsSavingTemplate(true)}
          />
          <ListRow
            icon="archive-outline"
            title={isArchived ? 'Mở lại dự án' : 'Lưu trữ dự án'}
            subtitle={isArchived ? undefined : 'Ẩn khỏi danh sách, không mất dữ liệu'}
            onPress={toggleArchive}
          />
          <ListRow icon="trash-outline" title="Xóa dự án" tone="danger" onPress={confirmRemove} />
        </Card>
      </Section>
      <SaveTemplateSheet
        isOpen={isSavingTemplate}
        kind="PROJECT"
        source={{ id: project.id, name }}
        onClose={() => setIsSavingTemplate(false)}
      />
    </Screen>
  );
}

export default function ProjectSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useProject(id);
  if (query.data) return <ProjectSettings project={query.data} />;
  return (
    <Screen hasBack title="Cài đặt dự án">
      <QueryState query={query}>{() => null}</QueryState>
    </Screen>
  );
}
