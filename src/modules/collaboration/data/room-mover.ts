import { isDeepStrictEqual } from "node:util";
import * as Y from "yjs";
import { decodeDocument } from "@/modules/collaboration/utils/document-codec";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

/** One side of a move: the old provider, the new server, or the saved copy in Postgres. */
export type RoomStore = {
  name: string;
  /** The room's raw Yjs state, or `null` when the room doesn't exist there. */
  read(roomId: string): Promise<Uint8Array | null>;
  /** Creates the room if needed and merges `update` into it (Yjs updates never overwrite). */
  write(roomId: string, update: Uint8Array): Promise<void>;
  /** People still connected to the room, when the store can tell. */
  activeUsers?(roomId: string): Promise<number>;
  /**
   * The store re-creates its Yjs history on every read (the saved JSON copy): merging two reads
   * would duplicate the document, so it may only seed a room that has no document yet.
   */
  seedOnly?: boolean;
};

export type MoveStatus =
  /** Copied and read back intact. */
  | "moved"
  /** The target already holds everything the source has. */
  | "up-to-date"
  /** A seed-only source and a target that already has a document: left alone. */
  | "target-has-document"
  /** Dry run: would be copied. */
  | "would-move"
  /** The source has no such room: recover it from the saved copy if that's acceptable. */
  | "missing-source"
  /** The source room exists but holds no document: check before recovering from the saved copy. */
  | "empty-source"
  /** The source bytes aren't a document this schema can read. */
  | "undecodable"
  | "too-large"
  /** Written, but reading back didn't return everything that was written. */
  | "mismatch"
  | "failed";

export type MoveResult = {
  articleId: string;
  status: MoveStatus;
  bytes?: number;
  /** People still editing at the source: run the move again once they're gone. */
  activeUsers?: number;
  detail?: string;
};

/** Statuses that need a person to look before the cutover is complete. */
export const NEEDS_ATTENTION: ReadonlySet<MoveStatus> = new Set([
  "missing-source",
  "empty-source",
  "undecodable",
  "too-large",
  "mismatch",
  "failed",
]);

/** True when `state` already contains every change in `source` (Yjs state vectors). */
function contains(state: Uint8Array, source: Uint8Array) {
  const have = Y.decodeStateVector(Y.encodeStateVectorFromUpdate(state));
  const need = Y.decodeStateVector(Y.encodeStateVectorFromUpdate(source));
  for (const [client, clock] of need) if ((have.get(client) ?? 0) < clock) return false;
  // Deletions don't advance a state vector: compare the documents as well.
  return isDeepStrictEqual(decodeDocument(state), decodeDocument(Y.mergeUpdates([state, source])));
}

/**
 * Copies one article's live document from `from` to `to`. Safe to repeat: Yjs updates merge, so
 * running it again after late edits at the source adds them without losing anything at the target.
 */
export async function moveRoom(
  articleId: string,
  from: RoomStore,
  to: RoomStore,
  options: { apply: boolean; maxBytes: number },
): Promise<MoveResult> {
  const roomId = roomIdFor(articleId);
  try {
    const source = await from.read(roomId);
    if (source === null) return { articleId, status: "missing-source" };
    const bytes = source.byteLength;
    const activeUsers = await from.activeUsers?.(roomId);
    const base = { articleId, bytes, ...(activeUsers ? { activeUsers } : {}) };
    if (bytes > options.maxBytes) return { ...base, status: "too-large" };
    let content;
    try {
      content = decodeDocument(source);
    } catch (error) {
      return { ...base, status: "undecodable", detail: (error as Error).message };
    }
    if (content === null) return { ...base, status: "empty-source" };

    const target = await to.read(roomId);
    if (from.seedOnly && target !== null && decodeDocument(target) !== null)
      return { ...base, status: "target-has-document" };
    if (target !== null && contains(target, source)) return { ...base, status: "up-to-date" };
    if (!options.apply) return { ...base, status: "would-move" };

    await to.write(roomId, source);
    const written = await to.read(roomId);
    if (written === null || !contains(written, source)) return { ...base, status: "mismatch" };
    return { ...base, status: "moved" };
  } catch (error) {
    return { articleId, status: "failed", detail: (error as Error).message };
  }
}
