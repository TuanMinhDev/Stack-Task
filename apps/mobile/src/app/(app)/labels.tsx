import type { Label } from '@stack-task/shared';
import { useState } from 'react';

import {
  Button,
  Card,
  EmptyState,
  IconButton,
  ListRow,
  QueryState,
  Screen,
  Sheet,
  SwatchPicker,
  TextField,
} from '@/components/ui';
import { LabelDot } from '@/features/tasks/components/label-sheet';
import {
  useCan,
  useCurrentWorkspace,
  useLabelActions,
  useLabels,
} from '@/features/workspaces/hooks/use-workspaces';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { SWATCHES } from '@/theme';
import { showAlert } from '@/lib/alert';

type Draft = Pick<Label, 'name' | 'color'> & { id?: string };

export default function LabelsScreen() {
  const workspace = useCurrentWorkspace();
  const canEdit = useCan(workspace?.id, 'MEMBER');
  const query = useLabels(workspace?.id);
  const { create, update, remove } = useLabelActions(workspace?.id ?? '');
  const [draft, setDraft] = useState<Draft | null>(null);
  const options = {
    onSuccess: () => setDraft(null),
    onError: (error: Error) => showToast(messageOf(error), { tone: 'error' }),
  };
  const save = () => {
    if (!draft) return;
    const input = { name: draft.name.trim(), color: draft.color };
    if (draft.id) update.mutate({ id: draft.id, ...input }, options);
    else create.mutate(input, options);
  };
  const add = () => setDraft({ name: '', color: SWATCHES[1]! });
  const confirmRemove = (label: Label) =>
    showAlert('Xóa nhãn?', `Nhãn “${label.name}” sẽ được gỡ khỏi mọi việc.`, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(label.id, options) },
    ]);
  return (
    <Screen
      hasBack
      title="Nhãn"
      subtitle={workspace?.name}
      actions={canEdit && <IconButton icon="add" label="Thêm nhãn" onPress={add} />}
    >
      <QueryState query={query}>
        {(labels) =>
          labels.length === 0 ? (
            <EmptyState
              icon="pricetags-outline"
              title="Chưa có nhãn"
              message="Dùng nhãn để gom việc giống nhau ở nhiều dự án."
              action={canEdit ? { label: 'Thêm nhãn', onPress: add } : undefined}
            />
          ) : (
            <Card isFlush>
              {labels.map((label) => (
                <ListRow
                  key={label.id}
                  title={label.name}
                  leading={<LabelDot color={label.color} />}
                  onPress={canEdit ? () => setDraft(label) : undefined}
                  trailing={
                    canEdit && (
                      <IconButton
                        icon="trash-outline"
                        size={18}
                        color="muted"
                        label={`Xóa nhãn ${label.name}`}
                        onPress={() => confirmRemove(label)}
                      />
                    )
                  }
                />
              ))}
            </Card>
          )
        }
      </QueryState>
      <Sheet
        isOpen={draft !== null}
        title={draft?.id ? 'Sửa nhãn' : 'Thêm nhãn'}
        onClose={() => setDraft(null)}
        footer={
          <Button
            label="Lưu nhãn"
            isDisabled={!draft?.name.trim()}
            isLoading={create.isPending || update.isPending}
            onPress={save}
          />
        }
      >
        <TextField
          label="Tên nhãn"
          value={draft?.name ?? ''}
          onChangeText={(name) => setDraft((current) => current && { ...current, name })}
          maxLength={50}
        />
        <SwatchPicker
          value={draft?.color ?? SWATCHES[1]!}
          onChange={(color) => setDraft((current) => current && { ...current, color })}
        />
      </Sheet>
    </Screen>
  );
}
