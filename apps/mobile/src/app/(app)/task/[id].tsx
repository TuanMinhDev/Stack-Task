import type { Task } from '@stack-task/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { Button, IconButton, QueryState, Screen, goBack } from '@/components/ui';
import { AttachmentSection } from '@/features/attachments/components/attachment-section';
import { CommentSection } from '@/features/comments/components/comment-section';
import { useProject } from '@/features/projects/hooks/use-projects';
import { toggleInStack, useStack } from '@/features/stack/hooks/use-stack';
import { SyncBanner } from '@/features/sync/components/sync-banner';
import { completeTask, deleteTasks, editTask } from '@/features/tasks/actions';
import { ActivityList } from '@/features/tasks/components/activity-list';
import { DependencyList } from '@/features/tasks/components/dependency-list';
import { ReviewPanel } from '@/features/tasks/components/review-panel';
import { SubtaskList } from '@/features/tasks/components/subtask-list';
import { TaskProperties } from '@/features/tasks/components/task-properties';
import { TimeSection } from '@/features/tasks/components/time-section';
import { useTask } from '@/features/tasks/hooks/use-tasks';
import { SaveTemplateSheet } from '@/features/templates/components/save-template-sheet';
import { useCan } from '@/features/workspaces/hooks/use-workspaces';
import { showToast } from '@/stores/toast-store';
import { createStyles, fonts, useColors } from '@/theme';
import { showAlert } from '@/lib/alert';

interface EditableTextProps {
  task: Task;
  field: 'title' | 'description';
  canEdit: boolean;
}

function EditableText({ task, field, canEdit }: EditableTextProps) {
  const styles = useStyles();
  const colors = useColors();
  const saved = task[field];
  const [draft, setDraft] = useState<string | null>(null);
  const isTitle = field === 'title';
  const save = () => {
    const value = draft?.trim();
    setDraft(null);
    if (value === undefined || value === saved || (isTitle && value === '')) return;
    void editTask(task, { [field]: value });
  };
  return (
    <TextInput
      accessibilityLabel={isTitle ? 'Tên việc' : 'Mô tả'}
      multiline
      editable={canEdit}
      scrollEnabled={false}
      submitBehavior={isTitle ? 'blurAndSubmit' : 'newline'}
      placeholder={isTitle ? 'Tên việc' : 'Thêm mô tả'}
      placeholderTextColor={colors.faint}
      maxLength={isTitle ? 255 : 10000}
      value={draft ?? saved}
      onChangeText={setDraft}
      onBlur={save}
      style={isTitle ? styles.title : styles.description}
    />
  );
}

function TaskDetail({ task }: { task: Task }) {
  const canEdit = useCan(task.workspaceId, 'MEMBER');
  const { data: project } = useProject(task.projectId);
  const { stack } = useStack();
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const isDone = task.completedAt !== null;
  const isInStack = stack.some(({ id }) => id === task.id);

  const toggleDone = () => {
    if (!isDone) return void completeTask(task);
    const status = project?.statuses.find(({ category }) => category === 'TODO');
    if (status) void editTask(task, { status });
  };
  const toggleStack = async () => {
    const isAdded = await toggleInStack(task);
    showToast(isAdded ? 'Đã thêm vào chồng việc' : 'Đã bỏ khỏi chồng việc');
  };
  const openMenu = () =>
    showAlert(task.title, undefined, [
      { text: 'Lưu thành mẫu', onPress: () => setIsSavingTemplate(true) },
      {
        text: 'Chuyển vào thùng rác',
        style: 'destructive',
        onPress: () => {
          goBack();
          void deleteTasks([task]);
        },
      },
      { text: 'Đóng', style: 'cancel' },
    ]);

  return (
    <Screen
      hasBack
      title={task.projectName}
      actions={
        canEdit && (
          <>
            {!isDone && (
              <IconButton
                icon={isInStack ? 'layers' : 'layers-outline'}
                label={isInStack ? 'Bỏ khỏi chồng việc' : 'Thêm vào chồng việc'}
                color={isInStack ? 'primary' : 'ink'}
                onPress={() => void toggleStack()}
              />
            )}
            <IconButton icon="ellipsis-horizontal" label="Thêm lựa chọn" onPress={openMenu} />
          </>
        )
      }
      footer={
        canEdit && (
          <Button
            tone={isDone ? 'soft' : 'primary'}
            icon={isDone ? 'refresh' : 'checkmark'}
            label={isDone ? 'Mở lại' : 'Hoàn thành'}
            onPress={toggleDone}
          />
        )
      }
    >
      <SyncBanner />
      <EditableText task={task} field="title" canEdit={canEdit} />
      <EditableText task={task} field="description" canEdit={canEdit} />
      <ReviewPanel task={task} />
      <TaskProperties task={task} canEdit={canEdit} />
      <SubtaskList task={task} canEdit={canEdit} />
      <TimeSection task={task} canEdit={canEdit && !isDone} />
      <DependencyList task={task} canEdit={canEdit} />
      <AttachmentSection task={task} canEdit={canEdit} />
      <CommentSection task={task} canEdit={canEdit} />
      <ActivityList taskId={task.id} />
      <SaveTemplateSheet
        isOpen={isSavingTemplate}
        kind="TASK"
        source={{ id: task.id, name: task.title }}
        onClose={() => setIsSavingTemplate(false)}
      />
    </Screen>
  );
}

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useTask(id);
  if (query.data) return <TaskDetail task={query.data} />;
  return (
    <Screen hasBack title="Công việc">
      <QueryState query={query}>{() => null}</QueryState>
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  title: {
    padding: 0,
    fontFamily: fonts.bold,
    fontSize: 23,
    lineHeight: 31,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  description: {
    padding: 0,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
}));
