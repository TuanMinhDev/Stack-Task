import { randomUUID } from 'node:crypto';
import {
  type DaySummary,
  type PersonalReport,
  type Project,
  type SavedFilter,
  type SearchResult,
  type Task,
  type Template,
  type WorkspaceReport,
  addDays,
  toLocalDate,
} from '@stack-task/shared';
import { describe, expect, it } from 'vitest';
import { streaksOf } from '../src/modules/reports/report.math';
import { Client, createTeam } from './helpers/client';

const TODAY = toLocalDate(new Date(), 'Asia/Ho_Chi_Minh');
const titles = (tasks: Task[]) => tasks.map(({ title }) => title);

describe('stack and day plan', () => {
  it('keeps the order, ignores foreign tasks and drops finished ones', async () => {
    const { owner, outsider, project } = await createTeam();
    const [a, b] = [
      await owner.createTask(project.id, { title: 'A' }),
      await owner.createTask(project.id, { title: 'B' }),
    ];
    const foreign = await outsider.createTask((await outsider.personalProject()).id);
    const ids = [b.id, foreign.id, a.id, b.id];
    expect(titles(await owner.call<Task[]>('put', '/stack', { ids }))).toEqual(['B', 'A']);
    await owner.complete(b, project);
    expect(titles(await owner.call<Task[]>('get', '/stack'))).toEqual(['A']);
  });

  it('suggests overdue work first and summarises the day', async () => {
    const client = await Client.signUp();
    const project = await client.personalProject();
    const later = await client.createTask(project.id, { title: 'Sau', estimateMinutes: 30 });
    const late = await client.createTask(project.id, {
      title: 'Trễ',
      dueDate: addDays(TODAY, -1),
      estimateMinutes: 60,
    });
    const suggested = await client.call<Task[]>('get', '/stack/suggestions');
    expect(titles(suggested)).toEqual(['Trễ', 'Sau']);
    const taskIds = [late.id, later.id];
    const planned = await client.call<DaySummary>('put', `/days/${TODAY}/plan`, { taskIds });
    expect(planned.plan).toMatchObject({ plannedMinutes: 90, plannedCount: 2 });
    await client.complete(late, project);
    const entry = {
      id: randomUUID(),
      taskId: late.id,
      kind: 'FOCUS',
      startedAt: new Date().toISOString(),
      seconds: 1500,
    };
    await client.call('post', '/time-entries', entry);
    await client.call('post', '/time-entries', entry);
    const body = { reflection: 'Ổn' };
    const day = await client.call<DaySummary>('put', `/days/${TODAY}/review`, body);
    expect(day).toMatchObject({ focusSeconds: 1500, plan: { reflection: 'Ổn' } });
    expect(titles(day.completed)).toEqual(['Trễ']);
    expect(titles(day.remaining)).toEqual(['Sau']);
  });
});

describe('reports', () => {
  it('computes streaks', () => {
    const dates = new Set(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-28', '2026-12-29']);
    expect(streaksOf(dates, '2026-12-30')).toEqual({ streak: 2, best: 3 });
    expect(streaksOf(dates, '2026-12-31')).toEqual({ streak: 0, best: 3 });
  });

  it('shows on-time rate, estimates and workload', async () => {
    const { owner, member, outsider, workspace, project } = await createTeam();
    const onTime = await owner.createTask(project.id, {
      assigneeId: member.user.id,
      dueDate: TODAY,
      estimateMinutes: 60,
    });
    const late = await owner.createTask(project.id, {
      assigneeId: member.user.id,
      dueDate: addDays(TODAY, -2),
    });
    await owner.createTask(project.id, { assigneeId: member.user.id, dueDate: addDays(TODAY, -1) });
    await member.call('post', '/time-entries', {
      taskId: onTime.id,
      kind: 'MANUAL',
      startedAt: new Date().toISOString(),
      seconds: 5400,
    });
    await member.complete(onTime, project);
    await member.complete(late, project);
    const mine = await member.call<PersonalReport>('get', '/reports/me');
    expect(mine).toMatchObject({
      streak: 1,
      onTimeRate: 50,
      focusSeconds: 5400,
      estimateRatio: 1.5,
    });
    const url = `/reports/workspaces/${workspace.id}`;
    const team = await owner.call<WorkspaceReport>('get', url);
    expect(team).toMatchObject({ completed: 2, open: 1, overdue: 1, onTimeRate: 50 });
    expect(team.workload[0]).toMatchObject({ user: { id: member.user.id }, completedTasks: 2 });
    await outsider.fail('get', url, undefined, 404, 'NOT_FOUND');
  });
});

describe('search and filters', () => {
  it('finds only what the user can see', async () => {
    const { owner, outsider, project, workspace } = await createTeam();
    const task = await owner.createTask(project.id, {
      title: 'Hợp đồng Bình Minh',
      priority: 'HIGH',
    });
    await owner.createTask(project.id, { title: 'Khác' });
    await owner.call('post', `/tasks/${task.id}/comments`, { body: 'Ký hợp đồng thứ sáu' });
    const url = `/search?q=${encodeURIComponent('hợp đồng')}`;
    const found = await owner.call<SearchResult>('get', url);
    expect(titles(found.tasks)).toEqual(['Hợp đồng Bình Minh']);
    expect(found.comments).toHaveLength(1);
    expect(await outsider.call('get', url)).toEqual({ tasks: [], projects: [], comments: [] });
    const body = {
      workspaceId: workspace.id,
      name: 'Quan trọng',
      criteria: { priorities: ['HIGH'] },
    };
    const saved = await owner.call<SavedFilter>('post', '/filters', body);
    expect(titles(await owner.call<Task[]>('post', '/filters/run', body))).toEqual([
      'Hợp đồng Bình Minh',
    ]);
    await outsider.fail('post', '/filters/run', body, 404, 'NOT_FOUND');
    await outsider.fail('delete', `/filters/${saved.id}`, undefined, 404, 'NOT_FOUND');
    await owner.call('delete', `/filters/${saved.id}`);
  });
});

describe('templates', () => {
  it('creates projects from built-in and saved templates', async () => {
    const { owner, member, workspace, project } = await createTeam();
    const url = `/templates?workspaceId=${workspace.id}&kind=PROJECT`;
    const [builtin] = await owner.call<Template[]>('get', url);
    const input = { workspaceId: workspace.id, name: 'Ra mắt', startDate: '2027-01-01' };
    const created = await owner.call<Project>('post', `/templates/${builtin!.id}/projects`, input);
    expect(created.totalTasks).toBe(builtin!.content.tasks.length);
    await member.fail('post', `/templates/${builtin!.id}/projects`, input, 403, 'FORBIDDEN');

    const task = await owner.createTask(project.id, {
      title: 'Đầu',
      dueDate: '2027-02-01',
      subtasks: ['x'],
    });
    await owner.createTask(project.id, { title: 'Cuối', dueDate: '2027-02-05' });
    const saved = await owner.call<Template>('post', '/templates', {
      kind: 'PROJECT',
      sourceId: project.id,
      name: 'Mẫu riêng',
    });
    const copy = await owner.call<Project>('post', `/templates/${saved.id}/projects`, {
      ...input,
      startDate: '2027-03-01',
    });
    const tasks = await owner.call<Task[]>('get', `/tasks?scope=project&projectId=${copy.id}`);
    expect(tasks.map(({ dueDate }) => dueDate)).toEqual(['2027-03-01', '2027-03-05']);

    const taskTemplate = await member.call<Template>('post', '/templates', {
      kind: 'TASK',
      sourceId: task.id,
      name: 'Việc mẫu',
    });
    const body = { projectId: project.id, startDate: TODAY };
    const fromTemplate = await member.call<Task>(
      'post',
      `/templates/${taskTemplate.id}/tasks`,
      body,
    );
    expect(fromTemplate).toMatchObject({ title: 'Đầu', subtasks: [{ title: 'x' }] });
    await member.fail('delete', `/templates/${saved.id}`, undefined, 403, 'FORBIDDEN');
    await owner.call('delete', `/templates/${saved.id}`);
  });
});
