import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import { listActivities } from './activity';
import * as bulk from './bulk.service';
import * as dependencies from './dependency.service';
import * as reviews from './review.service';
import * as subtasks from './subtask.service';
import * as query from './task.query';
import * as schema from './task.schema';
import * as service from './task.service';

const actor = (req: Request) => authOf(req).userId;
const taskId = (req: Request) => param(req, 'id');

export async function list(req: Request, res: Response) {
  res.json(await query.listTasks(actor(req), parse(schema.taskListSchema, req.query)));
}

export async function get(req: Request, res: Response) {
  res.json(await query.getTask(actor(req), taskId(req)));
}

export async function create(req: Request, res: Response) {
  const input = parse(schema.createTaskSchema, req.body);
  res.status(201).json(await service.createTask(actor(req), input));
}

export async function update(req: Request, res: Response) {
  const { changes, baseVersion } = parse(schema.updateTaskSchema, req.body);
  res.json(await service.updateTask(actor(req), taskId(req), changes, baseVersion));
}

export async function move(req: Request, res: Response) {
  const input = parse(schema.moveTaskSchema, req.body);
  res.json(await service.moveTask(actor(req), taskId(req), input));
}

export async function runBulk(req: Request, res: Response) {
  res.json(await bulk.runBulk(actor(req), parse(schema.bulkSchema, req.body)));
}

export async function undo(req: Request, res: Response) {
  res.json(await bulk.undoBulk(actor(req), param(req, 'undoId')));
}

export async function restore(req: Request, res: Response) {
  await bulk.restoreTask(actor(req), taskId(req));
  res.status(204).end();
}

export async function purge(req: Request, res: Response) {
  await bulk.purgeTask(actor(req), taskId(req));
  res.status(204).end();
}

export async function listActivity(req: Request, res: Response) {
  res.json(await listActivities(actor(req), taskId(req)));
}

export async function addSubtask(req: Request, res: Response) {
  const input = parse(schema.createSubtaskSchema, req.body);
  res.status(201).json(await subtasks.addSubtask(actor(req), taskId(req), input));
}

export async function updateSubtask(req: Request, res: Response) {
  const input = parse(schema.updateSubtaskSchema, req.body);
  const subtaskId = param(req, 'subtaskId');
  res.json(await subtasks.updateSubtask(actor(req), taskId(req), subtaskId, input));
}

export async function removeSubtask(req: Request, res: Response) {
  res.json(await subtasks.removeSubtask(actor(req), taskId(req), param(req, 'subtaskId')));
}

export async function reorderSubtasks(req: Request, res: Response) {
  const { ids } = parse(schema.orderSchema, req.body);
  res.json(await subtasks.reorderSubtasks(actor(req), taskId(req), ids));
}

export async function addDependency(req: Request, res: Response) {
  const { blockedById } = parse(schema.dependencySchema, req.body);
  res.status(201).json(await dependencies.addDependency(actor(req), taskId(req), blockedById));
}

export async function removeDependency(req: Request, res: Response) {
  const blockedById = param(req, 'blockedById');
  res.json(await dependencies.removeDependency(actor(req), taskId(req), blockedById));
}

export async function submitReview(req: Request, res: Response) {
  res.json(await reviews.submitForReview(actor(req), taskId(req)));
}

export async function approve(req: Request, res: Response) {
  res.json(await reviews.approveTask(actor(req), taskId(req)));
}

export async function reject(req: Request, res: Response) {
  const { note } = parse(schema.rejectSchema, req.body);
  res.json(await reviews.rejectTask(actor(req), taskId(req), note));
}
