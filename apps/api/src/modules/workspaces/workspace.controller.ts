import type { Request, Response } from 'express';
import { authOf, param, parse } from '../../lib/request';
import * as members from './member.service';
import {
  createWorkspaceSchema,
  joinSchema,
  memberRoleSchema,
  transferSchema,
  updateWorkspaceSchema,
} from './workspace.schema';
import * as service from './workspace.service';

const actor = (req: Request) => authOf(req).userId;
const workspaceId = (req: Request) => param(req, 'id');

export async function list(req: Request, res: Response) {
  res.json(await service.listWorkspaces(actor(req)));
}

export async function create(req: Request, res: Response) {
  const input = parse(createWorkspaceSchema, req.body);
  res.status(201).json(await service.createWorkspace(actor(req), input));
}

export async function update(req: Request, res: Response) {
  const input = parse(updateWorkspaceSchema, req.body);
  res.json(await service.updateWorkspace(actor(req), workspaceId(req), input));
}

export async function remove(req: Request, res: Response) {
  await service.deleteWorkspace(actor(req), workspaceId(req));
  res.status(204).end();
}

export async function join(req: Request, res: Response) {
  res.json(await service.joinByCode(actor(req), parse(joinSchema, req.body).code));
}

export async function resetInviteCode(req: Request, res: Response) {
  res.json(await service.resetInviteCode(actor(req), workspaceId(req)));
}

export async function listMembers(req: Request, res: Response) {
  res.json(await members.listMembers(actor(req), workspaceId(req)));
}

export async function changeRole(req: Request, res: Response) {
  const { role } = parse(memberRoleSchema, req.body);
  await members.changeRole(actor(req), workspaceId(req), param(req, 'userId'), role);
  res.status(204).end();
}

export async function removeMember(req: Request, res: Response) {
  await members.removeMember(actor(req), workspaceId(req), param(req, 'userId'));
  res.status(204).end();
}

export async function transfer(req: Request, res: Response) {
  const { userId } = parse(transferSchema, req.body);
  await members.transferOwnership(actor(req), workspaceId(req), userId);
  res.status(204).end();
}
