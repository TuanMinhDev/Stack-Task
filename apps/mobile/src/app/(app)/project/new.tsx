import type { Template } from '@stack-task/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Button, Card, Screen, Section, Text, TextField } from '@/components/ui';
import { ProjectForm } from '@/features/projects/components/project-form';
import { ProjectIcon } from '@/features/projects/components/project-icon';
import { type ProjectInput, useCreateProject } from '@/features/projects/hooks/use-projects';
import { useApplyProjectTemplate } from '@/features/templates/templates';
import { useCurrentWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { api, messageOf } from '@/lib/api-client';
import { todayDate } from '@/lib/format';
import { SWATCHES } from '@/theme';

const EMPTY: ProjectInput = {
  name: '',
  description: '',
  color: SWATCHES[0]!,
  icon: 'layers',
  requiresReview: false,
};

export default function NewProjectScreen() {
  const params = useLocalSearchParams<{ templateId?: string }>();
  const workspace = useCurrentWorkspace();
  const [value, setValue] = useState(EMPTY);
  const [templateId, setTemplateId] = useState(params.templateId ?? null);
  const { data: templates = [] } = useQuery({
    queryKey: ['templates', workspace?.id, 'PROJECT'],
    queryFn: () => api.get<Template[]>(`/templates?workspaceId=${workspace!.id}&kind=PROJECT`),
    enabled: Boolean(workspace),
  });
  const create = useCreateProject();
  const apply = useApplyProjectTemplate();
  const template = templates.find(({ id }) => id === templateId);
  const error = create.error ?? apply.error;
  if (!workspace) return null;

  const onSuccess = ({ id }: { id: string }) => router.replace(`/project/${id}`);
  const name = value.name.trim() || (template?.name ?? '');
  const submit = () => {
    const workspaceId = workspace.id;
    if (template) {
      const input = { templateId: template.id, workspaceId, name, startDate: todayDate() };
      return apply.mutate(input, { onSuccess });
    }
    create.mutate({ ...value, workspaceId }, { onSuccess });
  };

  return (
    <Screen
      isModal
      title="Tạo dự án"
      subtitle={workspace.name}
      footer={
        <Button
          label="Tạo dự án"
          isDisabled={!name}
          isLoading={create.isPending || apply.isPending}
          onPress={submit}
        />
      }
    >
      <Section title="Bắt đầu từ">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.templates}
        >
          {[null, ...templates].map((item) => {
            const isSelected = (item?.id ?? null) === templateId;
            return (
              <Card
                key={item?.id ?? 'blank'}
                style={[styles.template, isSelected && styles.selected]}
                onPress={() => setTemplateId(item?.id ?? null)}
              >
                <ProjectIcon
                  size={34}
                  icon={item?.content.icon ?? 'layers'}
                  color={item?.content.color ?? '#7C7F98'}
                />
                <Text variant="label" numberOfLines={2}>
                  {item?.name ?? 'Dự án trống'}
                </Text>
                <Text variant="small" color="muted">
                  {item ? `${item.content.tasks.length} việc` : 'Tự thêm việc'}
                </Text>
              </Card>
            );
          })}
        </ScrollView>
      </Section>
      {template ? (
        <>
          <TextField
            label="Tên dự án"
            value={value.name}
            placeholder={template.name}
            onChangeText={(next) => setValue({ ...value, name: next })}
            maxLength={120}
          />
          <Text color="muted">{template.description}. Hạn của từng việc được tính từ hôm nay.</Text>
        </>
      ) : (
        <ProjectForm value={value} isPersonal={workspace.isPersonal} onChange={setValue} />
      )}
      {error && <Text color="danger">{messageOf(error)}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  templates: { gap: 10 },
  template: { width: 138, minHeight: 138, gap: 6, padding: 13, borderWidth: 2 },
  selected: { borderColor: '#6B68D8' },
});
