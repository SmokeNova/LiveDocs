/**
 * Moves the live documents of articles that were already collaborative from Liveblocks to the
 * realtime server (or back, for a rollback). Dry run unless `--apply` is passed.
 *
 *   pnpm rooms:move                         # inventory + dry run, Liveblocks → realtime
 *   pnpm rooms:move --apply                 # copy and verify
 *   pnpm rooms:move --apply --only <id>     # one article
 *   pnpm rooms:move --apply --to liveblocks # rollback: realtime → Liveblocks
 *   pnpm rooms:move --apply --from-snapshot --only <id>
 *                                           # recover one room from its saved Postgres copy
 *
 * Needs DATABASE_URL, REALTIME_SERVER_URL and REALTIME_SECRET_KEY, plus LIVEBLOCKS_SECRET_KEY
 * unless only the saved copy is used. See docs/REALTIME_SETUP.md, "Moving existing articles".
 */
import { loadEnvConfig } from "@next/env";
import { RealtimeClient } from "@realtime/node";
import type { JSONContent } from "@tiptap/core";
import { Pool } from "pg";
import {
  moveRoom,
  NEEDS_ATTENTION,
  type MoveResult,
  type RoomStore,
} from "../src/modules/collaboration/data/room-mover";
import { encodeDocument } from "../src/modules/collaboration/utils/document-codec";
import { articleIdFromRoom } from "../src/modules/collaboration/utils/presence";

/** The realtime server's default `PUT /ydoc` limit. */
const MAX_BYTES = 16 * 1024 * 1024;
const TIMEOUT_MS = 30_000;

function flag(name: string) {
  return process.argv.includes(`--${name}`);
}
function option(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}
function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}
const isStatus = (error: unknown, status: number) =>
  typeof error === "object" && error !== null && (error as { status?: unknown }).status === status;

/** Liveblocks REST API (same endpoints `@liveblocks/node` uses), so no SDK is needed. */
function liveblocksStore(secret: string): RoomStore {
  const base = "https://api.liveblocks.io/v2/rooms";
  const call = async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${secret}`, ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok && response.status !== 404)
      throw Object.assign(new Error(`Liveblocks responded ${response.status}`), {
        status: response.status,
      });
    return response;
  };
  return {
    name: "Liveblocks",
    async read(roomId) {
      const response = await call(`/${encodeURIComponent(roomId)}/ydoc-binary`);
      if (response.status === 404) return null;
      return new Uint8Array(await response.arrayBuffer());
    },
    async write(roomId, update) {
      const put = () =>
        call(`/${encodeURIComponent(roomId)}/ydoc`, {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: new Uint8Array(update),
        });
      if ((await put()).status !== 404) return;
      // Private by default, like LiveDocs created them: grants are copied on each connect.
      await call("", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: roomId, defaultAccesses: [] }),
      });
      if ((await put()).status === 404) throw new Error("Liveblocks room could not be created.");
    },
    async activeUsers(roomId) {
      const response = await call(`/${encodeURIComponent(roomId)}/active_users`);
      if (response.status === 404) return 0;
      const body = (await response.json()) as { data?: unknown[] };
      return body.data?.length ?? 0;
    },
  };
}

function realtimeStore(url: string, secret: string): RoomStore {
  const client = new RealtimeClient({ url, secret });
  const options = () => ({ signal: AbortSignal.timeout(TIMEOUT_MS) });
  return {
    name: "realtime",
    async read(roomId) {
      try {
        return await client.readDocument(roomId, options());
      } catch (error) {
        if (isStatus(error, 404)) return null;
        throw error;
      }
    },
    async write(roomId, update) {
      await client.ensureRoom(roomId, options());
      await client.writeDocument(roomId, update, options());
    },
  };
}

/** The saved copy in Postgres: a recovery source only, since it can lag the live document. */
function snapshotStore(pool: Pool): RoomStore {
  return {
    name: "saved copy",
    seedOnly: true,
    async read(roomId) {
      const { rows } = await pool.query<{ content: unknown }>(
        "SELECT content FROM article_documents WHERE article_id = $1",
        [articleIdFromRoom(roomId)],
      );
      const content = rows[0]?.content as JSONContent | undefined;
      return content ? encodeDocument(content) : null;
    },
    async write() {
      throw new Error("The saved copy is never a move target.");
    },
  };
}

async function main() {
  loadEnvConfig(process.cwd());
  const apply = flag("apply");
  const toLiveblocks = option("to") === "liveblocks";
  const fromSnapshot = flag("from-snapshot");
  const only = option("only");
  if (fromSnapshot && (!only || toLiveblocks))
    throw new Error("--from-snapshot recovers one room at a time: pass --only <article id>.");

  const pool = new Pool({ connectionString: required("DATABASE_URL"), max: 1 });
  try {
    const realtime = realtimeStore(
      required("REALTIME_SERVER_URL"),
      required("REALTIME_SECRET_KEY"),
    );
    const from = fromSnapshot
      ? snapshotStore(pool)
      : toLiveblocks
        ? realtime
        : liveblocksStore(required("LIVEBLOCKS_SECRET_KEY"));
    const to = toLiveblocks ? liveblocksStore(required("LIVEBLOCKS_SECRET_KEY")) : realtime;

    const { rows } = await pool.query<{ id: string }>(
      "SELECT id FROM articles WHERE document_mode = 'collaborative'" +
        (only ? " AND id = $1" : "") +
        " ORDER BY created_at, id",
      only ? [only] : [],
    );
    console.log(
      `${apply ? "Moving" : "Dry run:"} ${rows.length} live article(s), ${from.name} → ${to.name}.`,
    );

    const results: MoveResult[] = [];
    for (const { id } of rows) {
      const result = await moveRoom(id, from, to, { apply, maxBytes: MAX_BYTES });
      results.push(result);
      const extra = [
        result.bytes === undefined ? "" : `${result.bytes} B`,
        result.activeUsers ? `${result.activeUsers} still connected at ${from.name}` : "",
        result.detail ?? "",
      ].filter(Boolean);
      console.log(
        `${result.status.padEnd(14)} ${id}${extra.length ? `  (${extra.join("; ")})` : ""}`,
      );
    }

    const counts = new Map<string, number>();
    for (const { status } of results) counts.set(status, (counts.get(status) ?? 0) + 1);
    console.log(
      `\nSummary: ${[...counts].map(([status, count]) => `${count} ${status}`).join(", ") || "nothing to do"}.`,
    );
    const busy = results.filter((result) => result.activeUsers).length;
    if (busy)
      console.log(
        `${busy} room(s) still had people connected at ${from.name}. Run this again once they've left: late edits merge in.`,
      );
    if (results.some((result) => NEEDS_ATTENTION.has(result.status))) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  // Never echo connection strings or keys.
  console.error(`Room move failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exitCode = 1;
});
