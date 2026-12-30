import type { TemplateKind } from '@stack-task/shared';
import { useState } from 'react';
import { Button, Sheet, Text, TextField } from '@/components/ui';
import { messageOf } from '@/lib/api-client';
import { showToast } from '@/stores/toast-store';
import { useSaveTemplate } from '../templates';

interface SaveTemplateSheetProps {
  isOpen: boolean;
  kind: TemplateKind;
  source: { id: string; name: string };
  onClose: () => void;
}

export function SaveTemplateSheet({ isOpen, kind, source, onClose }: SaveTemplateSheetProps) {
  const [name, setName] = useState(source.name.slice(0, 120));
  const [description, setDescription] = useState('');
  const save = useSaveTemplate();
  const submit = () =>
    save.mutate(
      { kind, sourceId: source.id, name, description },
      {
        onSuccess: () => {
          showToast('Đã lưu mẫu');
          onClose();
        },
      },
    );
  return (
    <Sheet
      isOpen={isOpen}
      title="Lưu thành mẫu"
      onClose={onClose}
      footer={
        <Button
          label="Lưu mẫu"
          isDisabled={!name.trim()}
          isLoading={save.isPending}
          onPress={submit}
        />
      }
    >
      <TextField label="Tên mẫu" value={name} onChangeText={setName} maxLength={120} />
      <TextField
        label="Mô tả"
        value={description}
        onChangeText={setDescription}
        maxLength={500}
        multiline
      />
      <Text variant="small" color="muted">
        {kind === 'PROJECT'
          ? 'Mẫu giữ các cột, tên việc, việc con và khoảng cách ngày. Không giữ người làm và bình luận.'
          : 'Mẫu giữ tên, mô tả, ưu tiên, thời gian dự kiến và việc con.'}
      </Text>
      {save.error && <Text color="danger">{messageOf(save.error)}</Text>}
    </Sheet>
  );
}
