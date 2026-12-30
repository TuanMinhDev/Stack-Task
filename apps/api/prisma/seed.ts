import { type Project, addDays, toLocalDate } from '@stack-task/shared';
import { prisma } from '../src/lib/prisma';
import { register } from '../src/modules/auth/auth.service';
import { addComment } from '../src/modules/comments/comment.service';
import { createLabel } from '../src/modules/labels/label.service';
import {
  createProject,
  listProjects,
  updateProject,
} from '../src/modules/projects/project.service';
import { replaceStack } from '../src/modules/stack/stack.service';
import { addDependency } from '../src/modules/tasks/dependency.service';
import { createTask, updateTask } from '../src/modules/tasks/task.service';
import { createWorkspace, joinByCode } from '../src/modules/workspaces/workspace.service';
import { LABELS, PEOPLE, PERSONAL_TASKS, TEAM_TASKS, type TaskSeed } from './seed-data';

const DAY_MS = 86_400_000;
const today = toLocalDate(new Date(), 'Asia/Ho_Chi_Minh');

async function seedTasks(
  project: Project,
  seeds: TaskSeed[],
  userIds: string[],
  labelIds: Map<string, string>,
): Promise<string[]> {
  const ids: string[] = [];
  for (const { due, time, minutes, who, column, labels = [], ...seed } of seeds) {
    const task = await createTask(userIds[0]!, {
      ...seed,
      projectId: project.id,
      subtasks: seed.subtasks ?? [],
      dueDate: due === null ? null : addDays(today, due),
      dueTime: time ?? null,
      estimateMinutes: minutes ?? null,
      assigneeId: userIds[who],
      labelIds: labels.map((name) => labelIds.get(name)!),
    });
    const status = project.statuses[column]!;
    if (column > 0) await updateTask(userIds[0]!, task.id, { statusId: status.id });
    if (status.category === 'DONE') {
      const completedAt = new Date(Date.now() + (due ?? 0) * DAY_MS);
      await prisma.task.update({
        where: { id: task.id },
        data: { completedAt, completedOnTime: true },
      });
      const seconds = Math.round((minutes ?? 30) * 60 * (0.8 + ids.length * 0.05));
      await prisma.timeEntry.create({
        data: {
          taskId: task.id,
          userId: userIds[who]!,
          kind: 'FOCUS',
          startedAt: completedAt,
          seconds,
        },
      });
    }
    ids.push(task.id);
  }
  return ids;
}

async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error('Thiếu SEED_PASSWORD trong .env');
  if ((await prisma.user.count()) > 0) {
    console.log('Đã có dữ liệu, bỏ qua');
    return;
  }
  const users = [];
  for (const person of PEOPLE) {
    users.push((await register({ ...person, password, deviceName: 'Dữ liệu mẫu' })).user);
  }
  const userIds = users.map(({ id }) => id);
  const owner = userIds[0]!;
  const workspace = await createWorkspace(owner, { name: 'Đội Marketing', color: '#E4572E' });
  for (const id of userIds.slice(1)) await joinByCode(id, workspace.inviteCode!);
  const labelIds = new Map<string, string>();
  for (const label of LABELS) {
    const { id } = await createLabel(owner, { ...label, workspaceId: workspace.id });
    labelIds.set(label.name, id);
  }
  const campaign = await createProject(owner, {
    workspaceId: workspace.id,
    name: 'Chiến dịch Tết 2027',
    description: 'Gian hàng, nội dung và khách mời cho mùa Tết',
    color: '#E4572E',
    icon: 'rocket',
    requiresReview: true,
  });
  const teamIds = await seedTasks(campaign, TEAM_TASKS, userIds, labelIds);
  await addDependency(owner, teamIds[4]!, teamIds[0]!);
  await addDependency(owner, teamIds[7]!, teamIds[8]!);
  const body = 'Mình đã gửi bản mới, @Hà Linh xem giúp phần màu nhé';
  await addComment(userIds[2]!, teamIds[0]!, { body, mentionIds: [owner] });
  await addComment(owner, teamIds[0]!, {
    body: 'Màu đỏ ổn rồi, chữ to thêm chút.',
    mentionIds: [],
  });

  const [personal] = await listProjects(owner, { workspaceId: undefined, archived: 'false' });
  const personalIds = await seedTasks(personal!, PERSONAL_TASKS, [owner], labelIds);
  await updateTask(owner, personalIds[0]!, {
    recurrence: { frequency: 'DAILY', interval: 1, weekdays: [], until: null },
  });
  await updateProject(owner, personal!.id, { description: 'Những việc riêng hằng ngày' });
  await replaceStack(owner, [teamIds[1]!, teamIds[0]!, teamIds[2]!, personalIds[0]!]);
  console.log(
    `Đã tạo ${users.length} tài khoản mẫu: ${PEOPLE.map(({ email }) => email).join(', ')}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
