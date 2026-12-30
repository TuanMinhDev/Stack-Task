import { type Task, canReviewTask } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Sheet, Text, TextField } from '@/components/ui';
import { useProject } from '@/features/projects/hooks/use-projects';
import { useWorkspace } from '@/features/workspaces/hooks/use-workspaces';
import { useCurrentUser } from '@/stores/session-store';
import { callTask } from '../actions';

export function ReviewPanel({ task }: { task: Task }) {
  const { data: project } = useProject(task.projectId);
  const role = useWorkspace(task.workspaceId)?.role ?? 'VIEWER';
  const user = useCurrentUser();
  const [isRejecting, setIsRejecting] = useState(false);
  const [note, setNote] = useState('');
  const url = `/tasks/${task.id}/review`;
  if (!project?.requiresReview || task.completedAt || role === 'VIEWER') return null;
  const canReview = canReviewTask(role, user.id, task.createdBy.id);
  const isPending = task.reviewState === 'PENDING';
  return (
    <Card style={styles.card}>
      {task.reviewState === 'REJECTED' && (
        <View>
          <Text variant="strong" color="danger">
            Bị trả lại
          </Text>
          <Text>{task.reviewNote}</Text>
        </View>
      )}
      {isPending && canReview && (
        <>
          <Text variant="strong">Việc này đang chờ bạn duyệt</Text>
          <View style={styles.row}>
            <Button
              tone="danger"
              label="Trả lại"
              style={styles.grow}
              onPress={() => setIsRejecting(true)}
            />
            <Button
              label="Duyệt"
              icon="checkmark"
              style={styles.grow}
              onPress={() => void callTask(`${url}/approve`)}
            />
          </View>
        </>
      )}
      {isPending && !canReview && (
        <Text color="muted">Đã gửi duyệt, đang chờ {task.createdBy.name} xem.</Text>
      )}
      {!isPending && (
        <Button
          tone="soft"
          icon="eye-outline"
          label={task.reviewState === 'REJECTED' ? 'Gửi duyệt lại' : 'Gửi duyệt'}
          onPress={() => void callTask(url)}
        />
      )}
      <Sheet
        isOpen={isRejecting}
        title="Lý do trả lại"
        onClose={() => setIsRejecting(false)}
        footer={
          <Button
            label="Trả lại"
            isDisabled={!note.trim()}
            onPress={() => {
              setIsRejecting(false);
              void callTask(`${url}/reject`, { note });
              setNote('');
            }}
          />
        }
      >
        <TextField
          autoFocus
          multiline
          placeholder="Cần sửa gì để được duyệt?"
          value={note}
          onChangeText={setNote}
          maxLength={500}
        />
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
});
