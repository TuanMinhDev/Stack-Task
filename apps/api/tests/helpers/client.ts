import type {
  AuthResult,
  CurrentUser,
  Project,
  StatusCategory,
  Task,
  Workspace,
} from '@stack-task/shared';
import supertest from 'supertest';
import { expect } from 'vitest';
import { createApp } from '../../src/app';

export const app = createApp();
export const PASSWORD = 'matkhau-123';

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

let counter = 0;

export class Client {
  user!: CurrentUser;
  tokens!: Pick<AuthResult, 'accessToken' | 'refreshToken'>;

  static async signUp(name = 'Người thử'): Promise<Client> {
    const client = new Client();
    counter += 1;
    const email = `user-${process.pid}-${Date.now()}-${counter}@test.local`;
    const response = await supertest(app)
      .post('/api/auth/register')
      .send({ name, email, password: PASSWORD, deviceName: 'Test' });
    expect(response.status).toBe(201);
    client.adopt(response.body as AuthResult);
    return client;
  }

  adopt({ user, accessToken, refreshToken }: AuthResult) {
    this.user = user;
    this.tokens = { accessToken, refreshToken };
  }

  request(method: Method, url: string) {
    return supertest(app)
      [method](`/api${url}`)
      .set('Authorization', `Bearer ${this.tokens.accessToken}`);
  }

  async call<T = Record<string, unknown>>(
    method: Method,
    url: string,
    body?: object,
    status = method === 'post' ? [200, 201, 204] : [200, 204],
  ): Promise<T> {
    const response = await this.request(method, url).send(body);
    expect(status, JSON.stringify(response.body)).toContain(response.status);
    return response.body as T;
  }

  async fail(method: Method, url: string, body: object | undefined, status: number, code: string) {
    const response = await this.request(method, url).send(body);
    expect({ status: response.status, code: response.body.code }).toEqual({ status, code });
    return response.body as { message: string; details: Record<string, unknown> };
  }

  createTask(projectId: string, input: object = {}): Promise<Task> {
    return this.call<Task>('post', '/tasks', { projectId, title: 'Việc thử', ...input });
  }

  complete(task: Task, project: Project): Promise<Task> {
    return this.call<Task>('patch', `/tasks/${task.id}`, {
      changes: { statusId: statusOf(project, 'DONE') },
    });
  }

  async personalProject(): Promise<Project> {
    return (await this.call<Project[]>('get', '/projects'))[0]!;
  }
}

export function statusOf(project: Project, category: StatusCategory): string {
  return project.statuses.find((status) => status.category === category)!.id;
}

export async function createTeam(projectInput: object = {}) {
  const [owner, member, outsider] = await Promise.all([
    Client.signUp('Chủ Nhóm'),
    Client.signUp('Thành Viên'),
    Client.signUp('Người Ngoài'),
  ]);
  const workspace = await owner.call<Workspace>('post', '/workspaces', { name: 'Nhóm thử' });
  await member.call('post', '/workspaces/join', { code: workspace.inviteCode });
  const project = await owner.call<Project>('post', '/projects', {
    workspaceId: workspace.id,
    name: 'Dự án thử',
    ...projectInput,
  });
  return { owner, member, outsider, workspace, project };
}
