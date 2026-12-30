import { type Project, STATUS_CATEGORIES, type StatusCategory } from '@stack-task/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  IconButton,
  Section,
  Sheet,
  SortableList,
  SwatchPicker,
  Text,
  TextField,
} from '@/components/ui';
import { LabelDot } from '@/features/tasks/components/label-sheet';
import { CATEGORY_META } from '@/features/tasks/meta';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { type StatusDraft, useProjectActions } from '../hooks/use-projects';
import { showAlert } from '@/lib/alert';

const ROW_HEIGHT = 56;
const NEW_STATUS: StatusDraft = { name: '', color: '#0C9488', category: 'IN_PROGRESS' };

interface Editing {
  index: number | null;
  draft: StatusDraft;
}

export function StatusEditor({ project }: { project: Project }) {
  const { saveStatuses } = useProjectActions(project.id);
  const [editing, setEditing] = useState<Editing | null>(null);
  const statuses: StatusDraft[] = project.statuses.map(({ id, name, color, category }) => ({
    id,
    name,
    color,
    category,
  }));

  const save = (next: StatusDraft[]) =>
    saveStatuses.mutate(next, {
      onSuccess: () => setEditing(null),
      onError: (error) => showToast(messageOf(error), { tone: 'error' }),
    });
  const saveDraft = () => {
    if (!editing) return;
    const { index, draft } = editing;
    if (index !== null) return save(statuses.map((item, i) => (i === index ? draft : item)));
    const doneIndex = statuses.findIndex(({ category }) => category === 'DONE');
    save([...statuses.slice(0, doneIndex), draft, ...statuses.slice(doneIndex)]);
  };
  const confirmRemove = (index: number) =>
    showAlert('Xóa cột?', 'Việc trong cột sẽ chuyển sang cột cùng loại.', [
      { text: 'Giữ lại', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => save(statuses.filter((_, i) => i !== index)),
      },
    ]);
  const setDraft = (changes: Partial<StatusDraft>) =>
    setEditing((current) => current && { ...current, draft: { ...current.draft, ...changes } });

  return (
    <Section
      title="Cột trạng thái"
      action={
        <Button
          isCompact
          tone="ghost"
          icon="add"
          label="Thêm cột"
          onPress={() => setEditing({ index: null, draft: NEW_STATUS })}
        />
      }
    >
      <Card isFlush>
        <SortableList
          items={statuses}
          rowHeight={ROW_HEIGHT}
          keyOf={({ id }) => id!}
          labelOf={({ name }) => name}
          onReorder={save}
          renderItem={(status, index) => (
            <View style={styles.row}>
              <LabelDot color={status.color} />
              <View style={styles.texts}>
                <Text numberOfLines={1}>{status.name}</Text>
                <Text variant="small" color="muted">
                  {CATEGORY_META[status.category].label}
                </Text>
              </View>
              <IconButton
                icon="create-outline"
                size={19}
                color="muted"
                label={`Sửa cột ${status.name}`}
                onPress={() => setEditing({ index, draft: status })}
              />
              <IconButton
                icon="trash-outline"
                size={19}
                color="muted"
                label={`Xóa cột ${status.name}`}
                onPress={() => confirmRemove(index)}
              />
            </View>
          )}
        />
      </Card>
      <Sheet
        isOpen={editing !== null}
        title={editing?.index === null ? 'Thêm cột' : 'Sửa cột'}
        onClose={() => setEditing(null)}
        footer={
          <Button
            label="Lưu cột"
            isDisabled={!editing?.draft.name.trim()}
            isLoading={saveStatuses.isPending}
            onPress={saveDraft}
          />
        }
      >
        <TextField
          label="Tên cột"
          value={editing?.draft.name ?? ''}
          onChangeText={(name) => setDraft({ name })}
          maxLength={60}
        />
        <SwatchPicker
          value={editing?.draft.color ?? NEW_STATUS.color}
          onChange={(color) => setDraft({ color })}
        />
        {editing?.index === null && (
          <View style={styles.categories}>
            <Text variant="label">Loại cột</Text>
            <View style={styles.chips}>
              {STATUS_CATEGORIES.map((category: StatusCategory) => (
                <Chip
                  key={category}
                  label={CATEGORY_META[category].label}
                  isActive={editing.draft.category === category}
                  onPress={() => setDraft({ category })}
                />
              ))}
            </View>
            <Text variant="small" color="muted">
              Loại cột cho app biết việc đang làm, chờ duyệt hay đã xong. Không đổi được sau khi
              tạo.
            </Text>
          </View>
        )}
      </Sheet>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingLeft: 14 },
  texts: { flex: 1, minWidth: 0 },
  categories: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
