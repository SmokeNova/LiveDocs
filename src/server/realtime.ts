import "server-only";
import { RealtimeClient } from "@realtime/node";
import type { RoomGateway } from "@/modules/collaboration/types";
import { AppError } from "@/server/errors";

let gateway: RoomGateway | undefined;

function rooms(): RoomGateway {
  const url = process.env.REALTIME_SERVER_URL?.trim();
  const secret = process.env.REALTIME_SECRET_KEY?.trim();
  if (!url || !secret?.startsWith("sk_"))
    throw new AppError(503, "REALTIME_NOT_CONFIGURED", "Live collaboration is not configured.");
  return (gateway ??= new RealtimeClient({ url, secret }).asRoomGateway({ timeoutMs: 5_000 }));
}

export const realtimeGateway: RoomGateway = {
  ensureRoom: (id) => rooms().ensureRoom(id),
  readDocument: (id) => rooms().readDocument(id),
  writeDocument: (id, update) => rooms().writeDocument(id, update),
  setAccess: (id, userId, access) => rooms().setAccess(id, userId, access),
  identify: (userId, info) => rooms().identify(userId, info),
  disconnectAll: (id) => rooms().disconnectAll(id),
  broadcast: (id, event) => rooms().broadcast(id, event),
  deleteRoom: (id) => rooms().deleteRoom(id),
};
