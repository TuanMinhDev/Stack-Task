import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NotificationPage, RealtimeEvent, Task, TaskComment } from '@stack-task/shared';
import { addDays, toLocalDate } from '@stack-task/shared';
import { io } from 'socket.io-client';
import { describe, expect, it } from 'vitest';
import { sendDueReminders } from '../src/jobs/due-reminders';
import { prisma } from '../src/lib/prisma';
import { filePath } from '../src/lib/storage';
import { createSocketServer } from '../src/realtime/socket';
import { Client, app, createTeam } from './helpers/client';

const typesOf = async (client: Client) =>
  (await client.call<NotificationPage>('get', '/notifications')).items.map(({ type }) => type);

describe('comments', () => {
  it('notifies mentions once and protects other people’s comments', async () => {
    const { owner, member, outsider, project } = await createTeam();
    const task = await owner.createTask(project.id, { assigneeId: member.user.id });
    const url = `/tasks/${task.id}/comments`;
    const mentionIds = [member.user.id, outsider.user.id];
    const comment = await owner.call<TaskComment>('post', url, {
      body: 'Xem giúp nhé',
      mentionIds,
    });
    expect(comment.mentionIds).toEqual([member.user.id]);
    expect(await typesOf(member)).toEqual(['MENTIONED', 'ASSIGNED']);
    expect(await typesOf(outsider)).toEqual([]);
    await member.call('post', url, { body: 'Đã xem' });
    expect((await typesOf(owner))[0]).toBe('COMMENTED');
    await member.fail('patch', `${url}/${comment.id}`, { body: 'X' }, 403, 'FORBIDDEN');
    await member.fail('delete', `${url}/${comment.id}`, undefined, 403, 'FORBIDDEN');
    const edited = await owner.call<TaskComment>('patch', `${url}/${comment.id}`, { body: 'Sửa' });
    expect(edited).toMatchObject({ body: 'Sửa', mentionIds: [] });
    expect(edited.editedAt).toBeTruthy();
    await owner.call('delete', `${url}/${comment.id}`);
    expect(await owner.call<TaskComment[]>('get', url)).toHaveLength(1);
  });

  it('marks notifications as read', async () => {
    const { owner, member, project } = await createTeam();
    await owner.createTask(project.id, { assigneeId: member.user.id });
    await owner.createTask(project.id, { assigneeId: member.user.id });
    const page = await member.call<NotificationPage>('get', '/notifications');
    expect(page.unreadCount).toBe(2);
    await member.call('post', `/notifications/${page.items[0]!.id}/read`);
    expect(
      (await member.call<NotificationPage>('get', '/notifications?unread=true')).items,
    ).toHaveLength(1);
    await member.call('post', '/notifications/read');
    expect((await member.call<NotificationPage>('get', '/notifications')).unreadCount).toBe(0);
  });
});

describe('attachments', () => {
  it('stores, serves and deletes files with their Vietnamese names', async () => {
    const { owner, member, outsider, project } = await createTeam();
    const task = await owner.createTask(project.id);
    const url = `/tasks/${task.id}/attachments`;
    const upload = await owner
      .request('post', url)
      .attach('file', Buffer.from('nội dung'), 'Báo cáo quý.txt');
    expect(upload.body).toMatchObject({ fileName: 'Báo cáo quý.txt', size: 10 });
    const fileUrl = `${url}/${upload.body.id}/file`;
    expect((await member.request('get', fileUrl)).text).toBe('nội dung');
    expect((await outsider.request('get', fileUrl)).status).toBe(404);
    await member.fail('delete', `${url}/${upload.body.id}`, undefined, 403, 'FORBIDDEN');
    const { storageKey } = await prisma.attachment.findUniqueOrThrow({
      where: { id: upload.body.id },
    });
    await owner.call('delete', `${url}/${upload.body.id}`);
    expect(existsSync(filePath(storageKey))).toBe(false);
  });
});

describe('due reminders', () => {
  it('sends each reminder once and again after the date changes', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const today = toLocalDate(new Date(), 'Asia/Ho_Chi_Minh');
    const tomorrow = addDays(today, 1);
    const task = await client.createTask(project.id, { dueDate: tomorrow, dueTime: '10:00' });
    const at = (time: string) => new Date(`${tomorrow}T${time}:00+07:00`);
    await sendDueReminders(at('08:30'));
    expect(await typesOf(client)).toEqual([]);
    await sendDueReminders(at('09:30'));
    await sendDueReminders(at('09:35'));
    expect(await typesOf(client)).toEqual(['DUE_SOON']);
    await sendDueReminders(at('10:05'));
    await sendDueReminders(at('10:10'));
    expect((await typesOf(client)).sort()).toEqual(['DUE_SOON', 'OVERDUE']);
    await client.call<Task>('patch', `/tasks/${task.id}`, { changes: { dueTime: '11:00' } });
    await sendDueReminders(at('10:30'));
    expect(await typesOf(client)).toHaveLength(3);
  });
});

describe('realtime', () => {
  it('sends changes to teammates only', async () => {
    const { owner, member, outsider, workspace, project } = await createTeam();
    const server = createServer(app);
    const socketServer = createSocketServer(server);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const url = `http://localhost:${(server.address() as AddressInfo).port}`;
    const connect = async (client: Client) => {
      const socket = io(url, {
        auth: { token: client.tokens.accessToken },
        transports: ['websocket'],
      });
      const events: RealtimeEvent[] = [];
      socket.on('change', (event: RealtimeEvent) => events.push(event));
      await new Promise<void>((resolve) => socket.on('connect', () => resolve()));
      return { socket, events };
    };
    const inside = await connect(member);
    const outside = await connect(outsider);
    const wait = () => new Promise((resolve) => setTimeout(resolve, 150));
    const task = await owner.createTask(project.id);
    await wait();
    expect(inside.events).toMatchObject([
      { scope: 'tasks', taskId: task.id, projectId: project.id },
    ]);
    expect(outside.events).toEqual([]);
    await owner.call('delete', `/workspaces/${workspace.id}/members/${member.user.id}`);
    await wait();
    const count = inside.events.length;
    await owner.createTask(project.id);
    await wait();
    expect(inside.events).toHaveLength(count);
    inside.socket.close();
    outside.socket.close();
    await socketServer.close();
  });
});
