import type { Template } from '@stack-task/shared';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  Card,
  EmptyState,
  Icon,
  IconButton,
  ListRow,
  QueryState,
  Screen,
  Section,
} from '@/components/ui';
import { ProjectIcon } from '@/features/projects/components/project-icon';
import { ProjectSheet } from '@/features/tasks/components/project-sheet';
import {
  useApplyTaskTemplate,
  useDeleteTemplate,
  useTemplates,
} from '@/features/templates/templates';
import { useCan, useCurrentWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { todayDate } from '@/lib/format';
import { showToast } from '@/stores/toast-store';
import { showAlert } from '@/lib/alert';

export default function TemplatesScreen() {
  const workspace = useCurrentWorkspace();
  const canManage = useCan(workspace?.id, 'ADMIN');
  const query = useTemplates(workspace?.id);
  const apply = useApplyTaskTemplate();
  const remove = useDeleteTemplate();
  const [selected, setSelected] = useState<Template | null>(null);
  const onError = (error: Error) => showToast(messageOf(error), { tone: 'error' });

  const confirmRemove = ({ id, name }: Template) =>
    showAlert('Xóa mẫu?', name, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(id, { onError }) },
    ]);
  const renderRows = (templates: Template[]) => (
    <Card isFlush>
      {templates.map((template) => {
        const isProject = template.kind === 'PROJECT';
        return (
          <ListRow
            key={template.id}
            title={template.name}
            subtitle={
              template.description ||
              (isProject ? `${template.content.tasks.length} việc` : 'Mẫu việc')
            }
            leading={
              isProject ? (
                <ProjectIcon
                  size={36}
                  icon={template.content.icon}
                  color={template.content.color}
                />
              ) : (
                <Icon name="document-text-outline" color="primary" />
              )
            }
            onPress={() => {
              if (!isProject) return setSelected(template);
              if (canManage) router.push(`/project/new?templateId=${template.id}`);
              else showToast('Chỉ chủ nhóm và quản trị tạo được dự án');
            }}
            trailing={
              template.workspaceId && canManage ? (
                <IconButton
                  icon="trash-outline"
                  size={18}
                  color="muted"
                  label={`Xóa mẫu ${template.name}`}
                  onPress={() => confirmRemove(template)}
                />
              ) : undefined
            }
          />
        );
      })}
    </Card>
  );

  return (
    <Screen hasBack title="Mẫu" subtitle={workspace?.name}>
      <QueryState query={query}>
        {(templates) => {
          const own = templates.filter(({ workspaceId }) => workspaceId);
          const builtin = templates.filter(({ workspaceId }) => !workspaceId);
          return (
            <>
              <Section title="Mẫu của nhóm" count={own.length}>
                {own.length > 0 ? (
                  renderRows(own)
                ) : (
                  <EmptyState
                    icon="copy-outline"
                    title="Chưa có mẫu riêng"
                    message="Mở cài đặt dự án hoặc một việc, rồi chọn Lưu thành mẫu."
                  />
                )}
              </Section>
              <Section title="Mẫu có sẵn">{renderRows(builtin)}</Section>
            </>
          );
        }}
      </QueryState>
      <ProjectSheet
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        onSelect={(project) =>
          apply.mutate(
            { templateId: selected!.id, projectId: project.id, startDate: todayDate() },
            { onSuccess: (task) => router.push(`/task/${task.id}`), onError },
          )
        }
      />
    </Screen>
  );
}
