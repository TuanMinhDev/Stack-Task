import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';
import { Button, Chip, EmptyState, Screen, Text, TextField, goBack } from '@/components/ui';
import { PRIORITY_META } from '@/features/tasks/meta';
import { DateSheet } from '@/features/tasks/components/date-sheet';
import { EstimateSheet } from '@/features/tasks/components/estimate-sheet';
import { LabelSheet } from '@/features/tasks/components/label-sheet';
import { PeopleSheet } from '@/features/tasks/components/people-sheet';
import { PrioritySheet } from '@/features/tasks/components/priority-sheet';
import { ProjectSheet } from '@/features/tasks/components/project-sheet';
import { useQuickAdd } from '@/features/tasks/use-quick-add';
import { formatDue, formatMinutes, formatRecurrence } from '@/lib/format';
import { showToast } from '@/stores/toast-store';
import { useColors } from '@/theme';

type OpenSheet = 'project' | 'date' | 'priority' | 'people' | 'label' | 'estimate' | null;

export default function NewTaskScreen() {
  const { projectId } = useLocalSearchParams<{ projectId?: string }>();
  const colors = useColors();
  const form = useQuickAdd(projectId);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { values, project } = form;
  const close = () => setSheet(null);
  const priority = PRIORITY_META[values.priority];
  const labelNames = [...values.labels.map(({ name }) => name), ...form.newLabels];

  const save = async (shouldContinue: boolean) => {
    setIsSaving(true);
    const task = await form.submit();
    setIsSaving(false);
    if (!task) return;
    if (!shouldContinue) return goBack();
    showToast(`Đã thêm “${task.title}”`);
    input.current?.focus();
  };

  if (!project) {
    return (
      <Screen isModal title="Thêm việc">
        <EmptyState
          icon="grid-outline"
          title="Chưa có dự án để thêm việc"
          message="Tạo một dự án trước, hoặc xin quyền Thành viên trong nhóm."
        />
      </Screen>
    );
  }

  return (
    <Screen
      isModal
      title="Thêm việc"
      footer={
        <View style={styles.footer}>
          <Button
            tone="soft"
            label="Thêm tiếp"
            isDisabled={!form.title || isSaving}
            onPress={() => void save(true)}
          />
          <Button
            label="Thêm việc"
            style={styles.grow}
            isDisabled={!form.title}
            isLoading={isSaving}
            onPress={() => void save(false)}
          />
        </View>
      }
    >
      <TextField
        ref={input}
        autoFocus
        placeholder="Gửi báo cáo 9h sáng mai #baocao !cao"
        value={form.text}
        onChangeText={form.setText}
        maxLength={255}
        returnKeyType="done"
        onSubmitEditing={() => void save(false)}
      />
      {form.title !== '' && form.title !== form.text.trim() && (
        <Text variant="small" color="muted">
          Tên việc: <Text variant="label">{form.title}</Text>
        </Text>
      )}
      <View style={styles.chips}>
        <Chip
          icon="ellipse"
          tint={project.color}
          label={project.name}
          onPress={() => setSheet('project')}
        />
        <Chip
          icon={values.recurrence ? 'repeat' : 'calendar-outline'}
          label={
            [formatDue(values), values.recurrence && formatRecurrence(values.recurrence)]
              .filter(Boolean)
              .join(', ') || 'Hạn'
          }
          isActive={values.dueDate !== null}
          onPress={() => setSheet('date')}
        />
        <Chip
          icon="flag"
          tint={colors[priority.color]}
          label={priority.label}
          onPress={() => setSheet('priority')}
        />
        {!form.isPersonal && (
          <Chip
            icon="person-outline"
            label={values.assignee?.name ?? 'Người làm'}
            isActive={values.assignee !== null}
            onPress={() => setSheet('people')}
          />
        )}
        <Chip
          icon="pricetag-outline"
          label={labelNames.join(', ') || 'Nhãn'}
          isActive={labelNames.length > 0}
          onPress={() => setSheet('label')}
        />
        <Chip
          icon="hourglass-outline"
          label={values.estimateMinutes ? formatMinutes(values.estimateMinutes) : 'Dự kiến'}
          isActive={values.estimateMinutes !== null}
          onPress={() => setSheet('estimate')}
        />
      </View>
      <TextField
        placeholder="Ghi chú thêm"
        multiline
        value={form.description}
        onChangeText={form.setDescription}
        maxLength={10000}
      />
      <Text variant="small" color="muted">
        Gõ ngày giờ tự nhiên như “thứ 6 tuần sau”, “mỗi thứ 2”. Dùng # cho nhãn, @ cho người làm,
        !cao cho ưu tiên, ~45p cho thời gian dự kiến.
      </Text>
      <ProjectSheet
        isOpen={sheet === 'project'}
        selectedId={project.id}
        onSelect={form.chooseProject}
        onClose={close}
      />
      <DateSheet
        isOpen={sheet === 'date'}
        value={values}
        onChange={form.override}
        onClose={close}
      />
      <PrioritySheet
        isOpen={sheet === 'priority'}
        value={values.priority}
        onChange={(next) => form.override({ priority: next })}
        onClose={close}
      />
      <PeopleSheet
        isOpen={sheet === 'people'}
        workspaceId={project.workspaceId}
        selectedId={values.assignee?.id}
        onSelect={(assignee) => form.override({ assignee })}
        onClose={close}
      />
      <LabelSheet
        isOpen={sheet === 'label'}
        workspaceId={project.workspaceId}
        selected={values.labels}
        onChange={(labels) => form.override({ labels })}
        onClose={close}
      />
      <EstimateSheet
        isOpen={sheet === 'estimate'}
        value={values.estimateMinutes}
        onChange={(estimateMinutes) => form.override({ estimateMinutes })}
        onClose={close}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
