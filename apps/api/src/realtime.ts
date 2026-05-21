import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import { Server as IOServer, type Socket } from "socket.io";

import { env } from "./config/env";

type AuthedSocket = Socket & {
  data: { userId: string; role: string; email: string };
};

let io: IOServer | null = null;

export function initRealtime(httpServer: HttpServer): IOServer {
  if (io) return io;

  io = new IOServer(httpServer, {
    path: "/realtime",
    cors: {
      origin: env.corsOrigins.length ? env.corsOrigins : "*",
      credentials: true,
    },
  });

  // JWT auth — accept either `auth.token` (handshake) or
  // `Authorization: Bearer …` (initial query upgrade).
  io.use((socket, next) => {
    const fromHandshake = socket.handshake.auth?.token as string | undefined;
    const fromHeader = (socket.handshake.headers.authorization ?? "")
      .replace(/^Bearer\s+/i, "")
      .trim();
    const token = fromHandshake || fromHeader;
    if (!token) return next(new Error("Missing auth token"));

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
      const sub = typeof decoded.sub === "string" ? decoded.sub : null;
      if (!sub) return next(new Error("Invalid token payload"));
      (socket as AuthedSocket).data = {
        userId: sub,
        role: typeof decoded.role === "string" ? decoded.role : "",
        email: typeof decoded.email === "string" ? decoded.email : "",
      };
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (raw) => {
    const socket = raw as AuthedSocket;
    socket.join(`user:${socket.data.userId}`);
    socket.emit("ready", { userId: socket.data.userId, at: Date.now() });
    socket.on("ping:client", () => socket.emit("pong:server", Date.now()));
  });

  return io;
}

export function getIO(): IOServer | null {
  return io;
}

/** Emit an event to a single user across all of their connected sockets. */
export function emitToUser(
  userId: string,
  event: string,
  payload: unknown,
): void {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}

/** Broadcast an event to every connected socket. */
export function broadcast(event: string, payload: unknown): void {
  if (!io) return;
  io.emit(event, payload);
}
