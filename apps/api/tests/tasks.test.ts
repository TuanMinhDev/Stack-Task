import { randomUUID } from 'node:crypto';
import { type Task, addDays, toLocalDate } from '@stack-task/shared';
import { describe, expect, it } from 'vitest';
import { Client, createTeam, statusOf } from './helpers/client';

const TODAY = toLocalDate(new Date(), 'Asia/Ho_Chi_Minh');
const list = (client: Client, projectId: string) =>
  client.call<Task[]>('get', `/tasks?scope=project&projectId=${projectId}`);

describe('tasks', () => {
  it('creates once for a repeated offline request', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const id = randomUUID();
    const input = { id, subtasks: ['Một', 'Hai'], dueDate: TODAY, dueTime: '09:00' };
    const task = await client.createTask(project.id, input);
    await client.createTask(project.id, input);
    expect(await list(client, project.id)).toHaveLength(1);
    expect(task).toMatchObject({ id, assignee: { id: client.user.id }, dueTime: '09:00' });
    expect(task.subtasks.map(({ title }) => title)).toEqual(['Một', 'Hai']);
    const url = `/tasks/${id}`;
    const cleared = await client.call<Task>('patch', url, { changes: { dueDate: null } });
    expect(cleared.dueTime).toBeNull();
  });

  it('refuses an id that belongs to someone else', async () => {
    const [first, second] = await Promise.all([Client.signUp(), Client.signUp()]);
    const task = await first.createTask((await first.personalProject()).id);
    const { id: projectId } = await second.personalProject();
    await second.fail('post', '/tasks', { id: task.id, projectId, title: 'X' }, 404, 'NOT_FOUND');
  });

  it('reports a version conflict with the current task', async () => {
    const { owner, member, project } = await createTeam();
    const task = await owner.createTask(project.id);
    const url = `/tasks/${task.id}`;
    await member.call('patch', url, { baseVersion: 1, changes: { title: 'Bản của thành viên' } });
    const stale = { baseVersion: 1, changes: { title: 'Bản của chủ nhóm' } };
    const { details } = await owner.fail('patch', url, stale, 409, 'VERSION_CONFLICT');
    expect(details.task).toMatchObject({ title: 'Bản của thành viên', version: 2 });
  });

  it('keeps the order after moving between columns', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const [a, b, c] = [
      await client.createTask(project.id, { title: 'A' }),
      await client.createTask(project.id, { title: 'B' }),
      await client.createTask(project.id, { title: 'C' }),
    ];
    const todo = statusOf(project, 'TODO');
    const move = (task: Task, statusId: string, afterId: string | null) =>
      client.call('post', `/tasks/${task.id}/move`, { statusId, afterId });
    const titles = async (statusId: string) =>
      (await list(client, project.id)).filter((t) => t.statusId === statusId).map((t) => t.title);
    await move(c, todo, null);
    expect(await titles(todo)).toEqual(['C', 'A', 'B']);
    await move(c, todo, a.id);
    expect(await titles(todo)).toEqual(['A', 'C', 'B']);
    for (let index = 0; index < 30; index += 1) await move(index % 2 ? b : c, todo, a.id);
    expect(await titles(todo)).toEqual(['A', 'B', 'C']);
    await move(a, statusOf(project, 'IN_PROGRESS'), null);
    expect(await titles(statusOf(project, 'IN_PROGRESS'))).toEqual(['A']);
  });

  it('creates the next task of a series once and takes it back on reopen', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const recurrence = { frequency: 'DAILY', interval: 2, weekdays: [], until: null };
    const task = await client.createTask(project.id, {
      dueDate: TODAY,
      recurrence,
      subtasks: ['Nhỏ'],
    });
    await client.complete(task, project);
    const next = (await list(client, project.id)).find(({ id }) => id !== task.id)!;
    expect(next).toMatchObject({
      dueDate: addDays(TODAY, 2),
      subtasks: [{ title: 'Nhỏ', isDone: false }],
    });
    const url = `/tasks/${task.id}`;
    await client.call('patch', url, { changes: { statusId: statusOf(project, 'TODO') } });
    expect(await list(client, project.id)).toHaveLength(1);
  });

  it('blocks completion until dependencies are done and refuses cycles', async () => {
    const { owner, member, project } = await createTeam();
    const first = await owner.createTask(project.id, { title: 'Trước' });
    const second = await owner.createTask(project.id, { title: 'Sau', assigneeId: member.user.id });
    const link = { blockedById: first.id };
    await owner.call('post', `/tasks/${second.id}/dependencies`, link);
    const reverse = { blockedById: second.id };
    await owner.fail('post', `/tasks/${first.id}/dependencies`, reverse, 409, 'DEPENDENCY_CYCLE');
    await owner.fail('post', `/tasks/${first.id}/dependencies`, link, 409, 'DEPENDENCY_CYCLE');
    const done = { changes: { statusId: statusOf(project, 'DONE') } };
    await member.fail('patch', `/tasks/${second.id}`, done, 409, 'TASK_BLOCKED');
    await owner.complete(first, project);
    const page = await member.call<{ items: { type: string }[] }>('get', '/notifications');
    expect(page.items.map(({ type }) => type)).toContain('UNBLOCKED');
    await member.complete(second, project);
  });

  it('manages subtasks and labels', async () => {
    const { owner, outsider, workspace, project } = await createTeam();
    const task = await owner.createTask(project.id, { subtasks: ['A', 'B'] });
    const url = `/tasks/${task.id}/subtasks`;
    const [a, b] = task.subtasks;
    await owner.call('patch', `${url}/${a!.id}`, { isDone: true });
    const ordered = await owner.call<Task>('put', `${url}/order`, { ids: [b!.id, a!.id] });
    expect(ordered.subtasks.map(({ title, isDone }) => [title, isDone])).toEqual([
      ['B', false],
      ['A', true],
    ]);
    const input = { workspaceId: workspace.id, name: 'Gấp', color: '#FF0000' };
    const label = await owner.call<{ id: string }>('post', '/labels', input);
    await owner.fail('post', '/labels', input, 409, 'LABEL_EXISTS');
    const labeled = await owner.call<Task>('patch', `/tasks/${task.id}`, {
      changes: { labelIds: [label.id] },
    });
    expect(labeled.labels).toMatchObject([{ name: 'Gấp' }]);
    const other = await outsider.createTask((await outsider.personalProject()).id);
    const change = { changes: { labelIds: [label.id] } };
    await outsider.fail('patch', `/tasks/${other.id}`, change, 400, 'UNKNOWN_LABEL');
  });

  it('moves a task to another workspace and drops what does not belong', async () => {
    const { owner, member, workspace, project } = await createTeam();
    const personal = await owner.personalProject();
    const label = await owner.call<{ id: string }>('post', '/labels', {
      workspaceId: workspace.id,
      name: 'Nhãn',
      color: '#00FF00',
    });
    const task = await owner.createTask(project.id, {
      assigneeId: member.user.id,
      labelIds: [label.id],
    });
    const url = `/tasks/${task.id}`;
    const moved = await owner.call<Task>('patch', url, { changes: { projectId: personal.id } });
    expect(moved).toMatchObject({ projectId: personal.id, assignee: null, labels: [] });
    await member.fail('get', url, undefined, 404, 'NOT_FOUND');
  });
});
