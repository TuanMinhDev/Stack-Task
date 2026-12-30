import type { SearchResult } from '@stack-task/shared';
import { prisma } from '../../lib/prisma';
import { commentInclude, toComment } from '../comments/comment.service';
import { projectInclude, toProjects } from '../projects/project.service';
import { taskInclude, toTask } from '../tasks/task.mapper';

export async function search(userId: string, text: string): Promise<SearchResult> {
  const workspace = { members: { some: { userId } } };
  const [tasks, projects, comments] = await Promise.all([
    prisma.task.findMany({
      where: {
        deletedAt: null,
        project: { workspace },
        OR: [
          { title: { contains: text } },
          { description: { contains: text } },
          { subtasks: { some: { title: { contains: text } } } },
          { labels: { some: { label: { name: { contains: text } } } } },
        ],
      },
      include: taskInclude,
      orderBy: [{ completedAt: 'asc' }, { updatedAt: 'desc' }],
      take: 40,
    }),
    prisma.project.findMany({
      where: { workspace, name: { contains: text } },
      include: projectInclude,
      take: 10,
    }),
    prisma.comment.findMany({
      where: { body: { contains: text }, task: { deletedAt: null, project: { workspace } } },
      include: { ...commentInclude, task: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);
  return {
    tasks: tasks.map(toTask),
    projects: await toProjects(projects),
    comments: comments.map((row) => ({ ...toComment(row), taskTitle: row.task.title })),
  };
}
