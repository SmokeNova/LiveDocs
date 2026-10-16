import "server-only";
import { Liveblocks, LiveblocksError } from "@liveblocks/node";
import { z } from "zod";
import type { RoomGateway } from "@/modules/collaboration/types";
import { AppError } from "@/server/errors";

let client: Liveblocks | undefined;

function liveblocks() {
  const secret = z.string().trim().startsWith("sk_").safeParse(process.env.LIVEBLOCKS_SECRET_KEY);
  // Never echo the configured value in diagnostics.
  if (!secret.success)
    throw new AppError(
      503,
      "REALTIME_NOT_CONFIGURED",
      "Live collaboration is not configured. See docs/REALTIME_SETUP.md.",
    );
  return (client ??= new Liveblocks({ secret: secret.data }));
}

export const liveblocksGateway: RoomGateway = {
  async ensureRoom(roomId) {
    // Private by default: only tokens minted by our auth endpoint can enter.
    await liveblocks().getOrCreateRoom(roomId, { defaultAccesses: [] });
  },
  async readDocument(roomId) {
    return new Uint8Array(await liveblocks().getYjsDocumentAsBinaryUpdate(roomId));
  },
  async writeDocument(roomId, update) {
    await liveblocks().sendYjsBinaryUpdate(roomId, update);
  },
  async authorize(userId, info, roomId, access) {
    const session = liveblocks().prepareSession(userId, { userInfo: info });
    session.allow(roomId, access === "write" ? ["*:write"] : ["*:read", "room:presence:write"]);
    const { status, body } = await session.authorize();
    return { status, body };
  },
  async deleteRoom(roomId) {
    try {
      await liveblocks().deleteRoom(roomId);
    } catch (error) {
      if (!(error instanceof LiveblocksError && error.status === 404)) throw error;
    }
  },
};
