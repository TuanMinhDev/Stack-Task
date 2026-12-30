import type { Attachment } from '@stack-task/shared';
import { refreshTokens } from '@/lib/api-client';
import { API_URL } from '@/lib/config';
import { getTokens } from '@/lib/tokens';
import type { LocalFile } from './pick-file';

export function toFormData({ file, name }: LocalFile): FormData {
  const form = new FormData();
  if (file) form.append('file', file, name);
  return form;
}

async function download({ id, taskId }: Attachment): Promise<Blob> {
  const load = () =>
    fetch(`${API_URL}/tasks/${taskId}/attachments/${id}/file`, {
      headers: { Authorization: `Bearer ${getTokens()?.accessToken}` },
    });
  let response = await load();
  if (response.status === 401 && (await refreshTokens())) response = await load();
  if (!response.ok) throw new Error('Không tải được tệp');
  return response.blob();
}

export async function openFile(attachment: Attachment): Promise<void> {
  const blob = await download(attachment);
  const file = new File([blob], attachment.fileName, { type: attachment.mimeType });
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((error: Error) => {
      if (error.name !== 'AbortError') throw error;
    });
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
