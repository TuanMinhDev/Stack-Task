import type { Attachment, Task } from '@stack-task/shared';
import { useState } from 'react';

import { Button, Card, IconButton, type IconName, ListRow, Section } from '@/components/ui';
import { useCan } from '@/features/workspaces/hooks/use-workspaces';
import { formatFileSize } from '@/lib/format';
import { useCurrentUser } from '@/stores/session-store';
import { openAttachment, useAttachmentActions, useAttachments } from '../attachments';
import { type LocalFile, pickDocument, pickImage } from '../pick-file';
import { showAlert } from '@/lib/alert';

function iconFor(mimeType: string): IconName {
  if (mimeType.startsWith('image/')) return 'image-outline';
  if (mimeType.startsWith('video/')) return 'videocam-outline';
  if (mimeType.includes('pdf')) return 'document-text-outline';
  return 'document-outline';
}

export function AttachmentSection({ task, canEdit }: { task: Task; canEdit: boolean }) {
  const user = useCurrentUser();
  const isManager = useCan(task.workspaceId, 'ADMIN');
  const { data: attachments = [] } = useAttachments(task.id);
  const { upload, remove } = useAttachmentActions(task.id);
  const [openingId, setOpeningId] = useState<string | null>(null);
  if (!canEdit && attachments.length === 0) return null;

  const add = async (pick: () => Promise<LocalFile | null>) => {
    const file = await pick();
    if (file) upload.mutate(file);
  };
  const choose = () =>
    showAlert('Đính kèm', 'Tối đa 15 MB mỗi tệp', [
      { text: 'Ảnh', onPress: () => void add(pickImage) },
      { text: 'Tệp', onPress: () => void add(pickDocument) },
      { text: 'Đóng', style: 'cancel' },
    ]);
  const open = async (attachment: Attachment) => {
    setOpeningId(attachment.id);
    await openAttachment(attachment);
    setOpeningId(null);
  };
  const confirmRemove = ({ id, fileName }: Attachment) =>
    showAlert('Xóa tệp?', fileName, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => remove.mutate(id) },
    ]);

  return (
    <Section
      title="Tệp đính kèm"
      count={attachments.length || undefined}
      action={
        canEdit && (
          <Button
            isCompact
            tone="ghost"
            icon="attach"
            label={upload.isPending ? 'Đang tải lên' : 'Thêm'}
            isLoading={upload.isPending}
            onPress={choose}
          />
        )
      }
    >
      {attachments.length > 0 && (
        <Card isFlush>
          {attachments.map((attachment) => (
            <ListRow
              key={attachment.id}
              icon={iconFor(attachment.mimeType)}
              title={attachment.fileName}
              subtitle={
                openingId === attachment.id
                  ? 'Đang mở'
                  : `${formatFileSize(attachment.size)}, ${attachment.uploader.name}`
              }
              onPress={() => void open(attachment)}
              trailing={
                (attachment.uploader.id === user.id || isManager) && (
                  <IconButton
                    icon="close"
                    size={17}
                    color="faint"
                    label={`Xóa ${attachment.fileName}`}
                    onPress={() => confirmRemove(attachment)}
                  />
                )
              }
            />
          ))}
        </Card>
      )}
    </Section>
  );
}
