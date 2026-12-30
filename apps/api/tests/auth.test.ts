import type { AuthResult, Project, SessionInfo, Workspace } from '@stack-task/shared';
import supertest from 'supertest';
import { describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { Client, PASSWORD, app, createTeam } from './helpers/client';

const post = (url: string, body: object) => supertest(app).post(`/api/auth${url}`).send(body);

describe('accounts', () => {
  it('creates a personal workspace and project on sign up', async () => {
    const client = await Client.signUp();
    const workspaces = await client.call<Workspace[]>('get', '/workspaces');
    expect(workspaces).toMatchObject([{ isPersonal: true, role: 'OWNER', inviteCode: null }]);
    expect((await client.personalProject()).statuses).toHaveLength(3);
  });

  it('rejects a taken email, a weak password and wrong credentials', async () => {
    const { user } = await Client.signUp();
    const base = { name: 'A', email: user.email, password: PASSWORD };
    expect((await post('/register', base)).body.code).toBe('EMAIL_TAKEN');
    expect((await post('/register', { ...base, password: '123' })).status).toBe(400);
    const wrong = await post('/login', { email: user.email, password: 'sai-mat-khau' });
    expect(wrong.body.code).toBe('INVALID_CREDENTIALS');
    expect(
      (await post('/login', { email: user.email.toUpperCase(), password: PASSWORD })).status,
    ).toBe(200);
  });
});

describe('tokens', () => {
  it('expires the access token and renews it with the refresh token', async () => {
    const client = await Client.signUp();
    const where = { userId: client.user.id };
    const session = await prisma.session.findFirstOrThrow({ where });
    expect(session.accessExpiresAt.getTime() - Date.now()).toBeLessThanOrEqual(15 * 60_000);
    const refreshDays = (session.refreshExpiresAt.getTime() - Date.now()) / 86_400_000;
    expect(refreshDays).toBeCloseTo(7, 1);
    await prisma.session.updateMany({ where, data: { accessExpiresAt: new Date(0) } });
    await client.fail('get', '/users/me', undefined, 401, 'ACCESS_TOKEN_EXPIRED');
    const { refreshToken } = client.tokens;
    const renewed = await post('/refresh', { refreshToken });
    client.adopt({ ...(renewed.body as AuthResult), user: client.user });
    await client.call('get', '/users/me');
  });

  it('forgives a lost response but revokes a stolen refresh token', async () => {
    const client = await Client.signUp();
    const { refreshToken } = client.tokens;
    expect((await post('/refresh', { refreshToken })).status).toBe(200);
    expect((await post('/refresh', { refreshToken })).status).toBe(200);
    const where = { userId: client.user.id };
    await prisma.session.updateMany({
      where,
      data: { refreshedAt: new Date(Date.now() - 600_000) },
    });
    expect((await post('/refresh', { refreshToken })).status).toBe(401);
    expect(await prisma.session.count({ where })).toBe(0);
  });

  it('refuses an expired refresh token', async () => {
    const client = await Client.signUp();
    await prisma.session.updateMany({
      where: { userId: client.user.id },
      data: { refreshExpiresAt: new Date(0) },
    });
    expect((await post('/refresh', { refreshToken: client.tokens.refreshToken })).status).toBe(401);
  });

  it('lists devices and signs others out when the password changes', async () => {
    const client = await Client.signUp();
    const other = new Client();
    other.adopt(
      (await post('/login', { email: client.user.email, password: PASSWORD, deviceName: 'iPad' }))
        .body,
    );
    const sessions = await client.call<SessionInfo[]>('get', '/auth/sessions');
    expect(sessions.map(({ deviceName }) => deviceName).sort()).toEqual(['Test', 'iPad']);
    const url = '/users/me/password';
    const body = { currentPassword: PASSWORD, newPassword: 'matkhau-moi-1' };
    await client.fail('put', url, { ...body, currentPassword: 'sai' }, 400, 'WRONG_PASSWORD');
    await client.call('put', url, body);
    await client.call('get', '/users/me');
    await other.fail('get', '/users/me', undefined, 401, 'ACCESS_TOKEN_EXPIRED');
  });
});

describe('deleting an account', () => {
  it('is blocked while owning a shared workspace, then anonymises the user', async () => {
    const { owner, member, workspace, project } = await createTeam();
    const body = { password: PASSWORD };
    await owner.fail('delete', '/users/me', body, 409, 'OWNS_WORKSPACE');
    const task = await member.createTask(project.id, { assigneeId: member.user.id });
    await member.call('delete', '/users/me', body);
    await member.fail('get', '/users/me', undefined, 401, 'ACCESS_TOKEN_EXPIRED');
    const kept = await owner.call<{ assignee: null; createdBy: { name: string } }>(
      'get',
      `/tasks/${task.id}`,
    );
    expect(kept).toMatchObject({ assignee: null, createdBy: { name: 'Tài khoản đã xóa' } });
    await owner.call('delete', `/workspaces/${workspace.id}`);
    await owner.call('delete', '/users/me', body);
  });
});

describe('avatars', () => {
  it('accepts images only and shows them to teammates only', async () => {
    const { owner, member, outsider } = await createTeam();
    const png = Buffer.from('iVBORw0KGgo=', 'base64');
    const upload = (name: string) =>
      owner.request('put', '/users/me/avatar').attach('file', png, name);
    expect((await upload('a.txt')).body.code).toBe('NOT_AN_IMAGE');
    expect((await upload('a.png')).body.avatarVersion).toBeTruthy();
    const url = `/users/${owner.user.id}/avatar`;
    expect((await member.request('get', url)).status).toBe(200);
    expect((await outsider.request('get', url)).status).toBe(404);
  });
});

describe('unknown input', () => {
  it('answers with readable errors', async () => {
    const client = await Client.signUp();
    await client.fail('get', '/tasks/khong-co', undefined, 404, 'NOT_FOUND');
    await client.fail('post', '/tasks', {}, 400, 'VALIDATION');
    expect((await supertest(app).get('/api/tasks')).status).toBe(401);
    expect(await client.call<Project[]>('get', '/projects?archived=true')).toEqual([]);
  });
});
