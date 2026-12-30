import type { BulkResult, NotificationPage, Task } from '@stack-task/shared';
import { describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { cleanUp } from '../src/jobs/cleanup';
import { Client, createTeam, statusOf } from './helpers/client';

describe('review', () => {
  it('goes through submit, reject and approve', async () => {
    const { owner, member, project } = await createTeam({ requiresReview: true });
    const task = await owner.createTask(project.id, { assigneeId: member.user.id });
    const url = `/tasks/${task.id}`;
    const done = { changes: { statusId: statusOf(project, 'DONE') } };
    await member.fail('patch', url, done, 409, 'REVIEW_REQUIRED');
    await owner.fail('post', `${url}/review/approve`, undefined, 409, 'NOT_PENDING');
    const submitted = await member.call<Task>('post', `${url}/review`);
    expect(submitted).toMatchObject({ reviewState: 'PENDING', statusCategory: 'REVIEW' });
    await member.fail('post', `${url}/review/approve`, undefined, 403, 'FORBIDDEN');
    await owner.fail('post', `${url}/review/reject`, {}, 400, 'VALIDATION');
    const rejected = await owner.call<Task>('post', `${url}/review/reject`, {
      note: 'Thiếu số liệu',
    });
    expect(rejected).toMatchObject({
      reviewState: 'REJECTED',
      reviewNote: 'Thiếu số liệu',
      statusCategory: 'IN_PROGRESS',
    });
    await member.call('post', `${url}/review`);
    const approved = await owner.call<Task>('post', `${url}/review/approve`);
    expect(approved).toMatchObject({
      reviewState: 'APPROVED',
      statusCategory: 'DONE',
      reviewNote: null,
    });
    const row = await prisma.task.findUniqueOrThrow({ where: { id: task.id } });
    expect(row.completedById).toBe(member.user.id);
    const types = async (client: Client) =>
      (await client.call<NotificationPage>('get', '/notifications')).items.map(({ type }) => type);
    expect(await types(member)).toEqual(['REVIEW_APPROVED', 'REVIEW_REJECTED', 'ASSIGNED']);
    expect((await types(owner)).slice(0, 2)).toEqual(['REVIEW_REQUESTED', 'REVIEW_REQUESTED']);
  });
});

describe('bulk actions and undo', () => {
  it('completes many tasks, reports failures and restores them', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const recurrence = { frequency: 'DAILY', interval: 1, weekdays: [], until: null };
    const [a, b, blocked, open] = [
      await client.createTask(project.id, { recurrence }),
      await client.createTask(project.id),
      await client.createTask(project.id),
      await client.createTask(project.id),
    ];
    await client.call('post', `/tasks/${blocked.id}/dependencies`, { blockedById: open.id });
    const result = await client.call<BulkResult>('post', '/tasks/bulk', {
      taskIds: [a.id, b.id, blocked.id],
      action: { type: 'COMPLETE' },
    });
    expect(result.taskIds).toEqual([a.id, b.id]);
    expect(result.failed).toMatchObject([{ taskId: blocked.id }]);
    expect(await prisma.task.count({ where: { projectId: project.id } })).toBe(5);
    expect(await client.call('post', `/tasks/undo/${result.undoId}`)).toEqual({ restored: 2 });
    expect(await prisma.task.count({ where: { projectId: project.id } })).toBe(4);
    expect(await client.call('get', `/tasks/${a.id}`)).toMatchObject({
      completedAt: null,
      statusCategory: 'TODO',
    });
    await client.fail('post', `/tasks/undo/${result.undoId}`, undefined, 404, 'NOT_FOUND');
  });

  it('undoes field changes but keeps newer edits', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const label = await client.call<{ id: string }>('post', '/labels', {
      workspaceId: project.workspaceId,
      name: 'Nhãn',
      color: '#00FF00',
    });
    const [a, b] = [await client.createTask(project.id), await client.createTask(project.id)];
    const changes = { priority: 'URGENT', dueDate: '2030-01-01', addLabelId: label.id };
    const { undoId } = await client.call<BulkResult>('post', '/tasks/bulk', {
      taskIds: [a.id, b.id],
      action: { type: 'UPDATE', changes },
    });
    await client.call('patch', `/tasks/${b.id}`, { changes: { title: 'Sửa sau' } });
    expect(await client.call('post', `/tasks/undo/${undoId}`)).toEqual({ restored: 1 });
    expect(await client.call('get', `/tasks/${a.id}`)).toMatchObject({
      priority: 'NORMAL',
      dueDate: null,
      labels: [],
    });
    expect(await client.call('get', `/tasks/${b.id}`)).toMatchObject({
      priority: 'URGENT',
      title: 'Sửa sau',
    });
  });

  it('moves to trash, restores, purges and cleans up after 30 days', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const [a, b] = [await client.createTask(project.id), await client.createTask(project.id)];
    await client.fail('delete', `/tasks/${a.id}`, undefined, 400, 'NOT_IN_TRASH');
    const action = { type: 'DELETE' };
    await client.call('post', '/tasks/bulk', { taskIds: [a.id, b.id], action });
    const trash = () => client.call<Task[]>('get', '/tasks?scope=trash');
    expect(await trash()).toHaveLength(2);
    await client.call('post', `/tasks/${a.id}/restore`);
    await client.call('get', `/tasks/${a.id}`);
    await prisma.task.update({
      where: { id: b.id },
      data: { deletedAt: new Date(Date.now() - 31 * 86_400_000) },
    });
    await cleanUp();
    expect(await trash()).toHaveLength(0);
    await client.call('post', '/tasks/bulk', { taskIds: [a.id], action });
    await client.call('delete', `/tasks/${a.id}`);
    expect(await prisma.task.count({ where: { projectId: project.id } })).toBe(0);
  });
});
