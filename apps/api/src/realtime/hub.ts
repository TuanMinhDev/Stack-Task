import type { RealtimeEvent } from '@stack-task/shared';
import type { Server } from 'socket.io';

let io: Server | null = null;

export const userRoom = (id: string) => `user:${id}`;
export const workspaceRoom = (id: string) => `workspace:${id}`;

export function attachServer(server: Server | null): void {
  io = server;
}

export function publishChange(event: RealtimeEvent): void {
  io?.to(workspaceRoom(event.workspaceId)).emit('change', event);
}

export function publishNotification(userIds: string[]): void {
  for (const id of userIds) io?.to(userRoom(id)).emit('notification');
}

export function joinWorkspace(userId: string, workspaceId: string): void {
  io?.in(userRoom(userId)).socketsJoin(workspaceRoom(workspaceId));
}

export function leaveWorkspace(userId: string, workspaceId: string): void {
  io?.to(userRoom(userId)).emit('change', { scope: 'workspace', workspaceId, actorId: userId });
  io?.in(userRoom(userId)).socketsLeave(workspaceRoom(workspaceId));
}

export function disconnectUser(userId: string): void {
  io?.in(userRoom(userId)).disconnectSockets(true);
}
