import { isDeepStrictEqual } from "node:util";
import { eq } from "drizzle-orm";
import {
  articleRepository,
  type ArticleDatabase,
} from "@/modules/articles/data/article-repository";
import { validateDocument } from "@/modules/articles/data/validate-document";
import { articleIdSchema } from "@/modules/articles/schemas";
import { decodeDocument, encodeDocument } from "@/modules/collaboration/utils/document-codec";
import {
  articleIdFromRoom,
  presenceColor,
  presenceColorIndex,
  roomIdFor,
} from "@/modules/collaboration/utils/presence";
import type { JSONContent } from "@tiptap/core";
import type { RoomGateway } from "@/modules/collaboration/types";
import { documentInsights } from "@/modules/editor/utils/document-insights";
import {
  requireCapability,
  resolveArticleAccess,
  unavailable,
} from "@/modules/sharing/data/article-access";
import { user } from "@/server/db/auth-schema";
import { AppError } from "@/server/errors";
import { shownPhoto } from "@/modules/account/data/shown-photo";

/**
 * The realtime server has no room for an article Postgres says is live: its live copy hasn't been
 * moved to this server yet (see `pnpm rooms:move`). Editing waits rather than starting from a
 * blank room that would overwrite the saved copy.
 */
export const roomNotReady = () =>
  new AppError(
    503,
    "ROOM_NOT_READY",
    "This article’s live copy is still being moved. Your saved version is safe; try again in a few minutes.",
  );
/** Both realtime gateways report a room that doesn't exist as HTTP 404. */
const isMissingRoom = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { status?: unknown }).status === 404;
const orNotReady = (error: unknown): never => {
  throw isMissingRoom(error) ? roomNotReady() : error;
};

/**
 * The realtime server owns the live document; Postgres keeps the portable snapshot that lists,
 * search, public reading and downloads use. Access always comes from our grants; a room's
 * permissions are only a copy, widened here from Postgres and narrowed by sharing changes.
 */
export function collaborationService(
  db: ArticleDatabase,
  rooms: RoomGateway,
  hooks: {
    /** Runs after a changed snapshot commits (image cleanup); its failures never fail a sync. */
    afterSnapshot?: (id: string, content: JSONContent) => Promise<void>;
  } = {},
) {
  /** Moves a saved article into its room exactly once, under the article row lock. */
  async function seed(id: string) {
    await db.transaction(async (tx) => {
      const repo = articleRepository(tx);
      const row = await repo.lockArticle(id);
      if (!row) throw unavailable();
      if (row.documentMode === "collaborative") return;
      const content = await repo.readDocument(id);
      if (!content) throw unavailable();
      const roomId = roomIdFor(id);
      await rooms.ensureRoom(roomId);
      // An earlier attempt may have seeded the room and then failed to commit: never duplicate.
      if (decodeDocument(await rooms.readDocument(roomId)) === null)
        await rooms.writeDocument(roomId, encodeDocument(content));
      await repo.setDocumentMode(id, "collaborative");
    });
  }

  /**
   * Copies the live document into Postgres. Callers authorize first. `problem` is the code of a
   * live document the saved copy can't take (too large, or invalid), so the editor can say why its
   * public page and downloads aren't catching up.
   */
  async function update(id: string): Promise<{ changed: boolean; problem?: string }> {
    let problem: string | undefined;
    const saved = await db.transaction(async (tx) => {
      const repo = articleRepository(tx);
      // The lock orders concurrent refreshes, so an older read never overwrites a newer one.
      const row = await repo.lockArticle(id);
      if (!row || row.documentMode !== "collaborative") return false;
      const live = decodeDocument(await rooms.readDocument(roomIdFor(id)).catch(orNotReady));
      if (!live) return false;
      let content;
      try {
        content = validateDocument(live);
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
        // Keep the last valid snapshot; the live document is unaffected.
        console.error(
          `Collaboration snapshot skipped: ${error.code}${error.detail ? ` (${error.detail})` : ""}.`,
        );
        problem = error.code;
        return false;
      }
      // ProseMirror builds prototype-less attrs; compare plain JSON like Postgres returns.
      if (isDeepStrictEqual(await repo.readDocument(id), JSON.parse(JSON.stringify(content))))
        return false;
      await repo.updateDocument(id, content, documentInsights(content).text);
      await repo.touch(id);
      return content;
    });
    if (!saved) return { changed: false, ...(problem ? { problem } : {}) };
    await hooks.afterSnapshot?.(id, saved).catch(() => {
      console.error("Image cleanup after a snapshot failed; it retries on the next one.");
    });
    return { changed: true };
  }
  const refresh = async (id: string) => (await update(id)).changed;

  return {
    refresh,
    /**
     * Copies the actor's current grant into the room's permissions and returns an ID token.
     * The realtime server checks those permissions on every connect, so sharing can narrow them
     * later. A live article whose room is missing is refused with `ROOM_NOT_READY`.
     */
    async authorize(actorId: string, room: unknown) {
      const id = articleIdFromRoom(room);
      // Strangers are refused before anything is created.
      const { policy } = await resolveArticleAccess(db, id, actorId);
      if (policy.documentMode === "local") await seed(id);
      const profile = await db.transaction(async (tx) => {
        // Sharing changes lock this row for update, so a revoke can't land between reading the
        // grant and copying it, and be undone by this request.
        const { access } = await resolveArticleAccess(tx, id, actorId, { lock: "share" });
        await rooms
          .setAccess(roomIdFor(id), actorId, access.canEdit ? "write" : "read")
          .catch(orNotReady);
        const [row] = await tx
          .select({ name: user.name, image: user.image })
          .from(user)
          .where(eq(user.id, actorId));
        const avatar = shownPhoto(row?.image, actorId);
        return {
          name: row?.name ?? "Collaborator",
          ...(avatar ? { avatar } : {}),
        };
      });
      const colorIndex = presenceColorIndex(actorId);
      return rooms.identify(actorId, {
        ...profile,
        color: presenceColor(colorIndex),
        colorIndex,
      });
    },
    async sync(actorId: string, input: unknown) {
      const id = articleIdSchema.parse(input);
      const { access } = await resolveArticleAccess(db, id, actorId);
      requireCapability(access, "canEdit");
      const { changed, problem } = await update(id);
      return { updated: changed, ...(problem ? { problem } : {}) };
    },
    async removeRoom(id: string) {
      try {
        await rooms.deleteRoom(roomIdFor(id));
      } catch {
        // The article and its grants are already gone, so the orphaned room admits nobody.
        console.error("Could not delete a collaboration room. Remove it from the dashboard.");
      }
    },
  };
}
