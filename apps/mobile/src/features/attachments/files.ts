import type { Attachment } from '@stack-task/shared';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { refreshTokens } from '@/lib/api-client';
import { API_URL } from '@/lib/config';
import { getTokens } from '@/lib/tokens';
import type { LocalFile } from './pick-file';

export function toFormData({ uri, name, type }: LocalFile): FormData {
  const form = new FormData();
  form.append('file', { uri, name, type } as unknown as Blob);
  return form;
}

async function download(attachment: Attachment): Promise<File> {
  const folder = new Directory(Paths.cache, 'attachments', attachment.id);
  folder.create({ intermediates: true, idempotent: true });
  const file = new File(folder, attachment.fileName.replace(/[/\\:]/g, '-'));
  if (file.exists) return file;
  const url = `${API_URL}/tasks/${attachment.taskId}/attachments/${attachment.id}/file`;
  const run = () =>
    File.downloadFileAsync(url, file, {
      headers: { Authorization: `Bearer ${getTokens()?.accessToken}` },
      idempotent: true,
    });
  try {
    await run();
  } catch {
    await refreshTokens();
    await run();
  }
  return file;
}

export async function openFile(attachment: Attachment): Promise<void> {
  const file = await download(attachment);
  await Sharing.shareAsync(file.uri, { mimeType: attachment.mimeType });
}
