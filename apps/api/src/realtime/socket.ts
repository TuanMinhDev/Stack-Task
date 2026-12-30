import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { prisma } from '../lib/prisma';
import { findSession } from '../modules/auth/session.service';
import { attachServer, userRoom, workspaceRoom } from './hub';

export function createSocketServer(server: HttpServer): Server {
  const io = new Server(server, { cors: { origin: true } });
  io.use(async (socket, next) => {
    try {
      const { userId } = await findSession(socket.handshake.auth.token as string | undefined);
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId },
        select: { workspaceId: true },
      });
      const rooms = memberships.map(({ workspaceId }) => workspaceRoom(workspaceId));
      await socket.join([userRoom(userId), ...rooms]);
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });
  attachServer(io);
  return io;
}
