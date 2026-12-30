import type { Member, Project, Task, Workspace } from '@stack-task/shared';
import { describe, expect, it } from 'vitest';
import { Client, createTeam, statusOf } from './helpers/client';

describe('members and roles', () => {
  it('joins by code once and notifies managers', async () => {
    const { owner, member, workspace } = await createTeam();
    const code = { code: workspace.inviteCode!.toLowerCase() };
    await member.fail('post', '/workspaces/join', code, 409, 'ALREADY_MEMBER');
    await member.fail('post', '/workspaces/join', { code: 'AAAAAAAA' }, 404, 'NOT_FOUND');
    const page = await owner.call<{ items: { type: string }[] }>('get', '/notifications');
    expect(page.items[0]!.type).toBe('MEMBER_JOINED');
    const changed = await owner.call<Workspace>('post', `/workspaces/${workspace.id}/invite-code`);
    expect(changed.inviteCode).not.toBe(workspace.inviteCode);
  });

  it('limits what each role can do', async () => {
    const { owner, member, outsider, workspace, project } = await createTeam();
    const task = await owner.createTask(project.id);
    await member.createTask(project.id);
    await member.fail('patch', `/projects/${project.id}`, { name: 'X' }, 403, 'FORBIDDEN');
    await outsider.fail('get', `/projects/${project.id}`, undefined, 404, 'NOT_FOUND');
    await outsider.fail('get', `/tasks/${task.id}`, undefined, 404, 'NOT_FOUND');
    const url = `/workspaces/${workspace.id}/members/${member.user.id}`;
    await member.fail('patch', url, { role: 'ADMIN' }, 403, 'FORBIDDEN');
    await owner.call('patch', url, { role: 'VIEWER' });
    await member.call('get', `/tasks/${task.id}`);
    const change = { changes: { title: 'X' } };
    await member.fail('patch', `/tasks/${task.id}`, change, 403, 'FORBIDDEN');
    const assign = { projectId: project.id, title: 'X', assigneeId: member.user.id };
    await owner.fail('post', '/tasks', assign, 400, 'VIEWER_ASSIGNEE');
  });

  it('unassigns tasks when a member leaves and lets ownership move', async () => {
    const { owner, member, workspace, project } = await createTeam();
    const task = await owner.createTask(project.id, { assigneeId: member.user.id });
    const members = `/workspaces/${workspace.id}/members`;
    await owner.fail('delete', `${members}/${owner.user.id}`, undefined, 409, 'OWNER_CANNOT_LEAVE');
    await member.call('delete', `${members}/${member.user.id}`);
    expect((await owner.call<Task>('get', `/tasks/${task.id}`)).assignee).toBeNull();
    await member.fail('get', `/tasks/${task.id}`, undefined, 404, 'NOT_FOUND');
    await member.call('post', '/workspaces/join', { code: workspace.inviteCode });
    await owner.call('post', `/workspaces/${workspace.id}/transfer`, { userId: member.user.id });
    const roles = (await owner.call<Member[]>('get', members)).map(({ role }) => role);
    expect(roles).toEqual(['OWNER', 'ADMIN']);
  });
});

describe('projects', () => {
  it('counts progress, archives and deletes', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const task = await client.createTask(project.id);
    await client.createTask(project.id);
    await client.complete(task, project);
    const url = `/projects/${project.id}`;
    expect(await client.call('get', url)).toMatchObject({ totalTasks: 2, doneTasks: 1 });
    await client.call('patch', url, { isArchived: true });
    expect(await client.call('get', '/projects')).toEqual([]);
    expect(await client.call('get', '/tasks?scope=mine')).toEqual([]);
    await client.fail('delete', url, undefined, 409, 'LAST_PROJECT');
    const { workspaceId } = project;
    await client.call('post', '/projects', { workspaceId, name: 'Dự án khác' });
    await client.call('delete', url);
    await client.fail('get', `/tasks/${task.id}`, undefined, 404, 'NOT_FOUND');
  });

  it('edits columns without losing tasks', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const url = `/projects/${project.id}/statuses`;
    const [todo, doing, done] = project.statuses;
    const extra = { name: 'Ý tưởng', color: '#111111', category: 'TODO' };
    const updated = await client.call<Project>('put', url, {
      statuses: [extra, todo, doing, done],
    });
    expect(updated.statuses.map(({ name }) => name)).toEqual([
      'Ý tưởng',
      'Cần làm',
      'Đang làm',
      'Xong',
    ]);
    const task = await client.createTask(project.id, { statusId: todo!.id });
    const [idea] = updated.statuses;
    await client.call('put', url, { statuses: [idea, doing, done] });
    expect((await client.call<Task>('get', `/tasks/${task.id}`)).statusId).toBe(idea!.id);
    await client.fail('put', url, { statuses: [idea, doing] }, 400, 'NO_DONE');
    const relabeled = [{ ...idea, category: 'DONE' }, doing, done];
    await client.fail('put', url, { statuses: [...relabeled, extra] }, 400, 'CATEGORY_LOCKED');
    await client.call('patch', `/tasks/${task.id}`, { changes: { statusId: doing!.id } });
    await client.fail('put', url, { statuses: [idea, done] }, 409, 'STATUS_IN_USE');
  });

  it('adds a review column when review is turned on', async () => {
    const { owner, project } = await createTeam();
    const updated = await owner.call<Project>('patch', `/projects/${project.id}`, {
      requiresReview: true,
    });
    expect(updated.statuses.map(({ category }) => category)).toEqual([
      'TODO',
      'IN_PROGRESS',
      'REVIEW',
      'DONE',
    ]);
    expect(statusOf(updated, 'REVIEW')).toBeTruthy();
  });
});
