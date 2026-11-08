import * as Y from "yjs";
import { describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { moveRoom, type RoomStore } from "@/modules/collaboration/data/room-mover";
import { decodeDocument, encodeDocument } from "@/modules/collaboration/utils/document-codec";
import { roomIdFor } from "@/modules/collaboration/utils/presence";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const ROOM = roomIdFor(ID);
const paragraph = (text: string): JSONContent => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

/** An in-memory store whose rooms merge updates the way both realtime servers do. */
function store(name: string, active = 0) {
  const rooms = new Map<string, Y.Doc>();
  const writes: string[] = [];
  const room: RoomStore = {
    name,
    async read(roomId) {
      const ydoc = rooms.get(roomId);
      return ydoc ? Y.encodeStateAsUpdate(ydoc) : null;
    },
    async write(roomId, update) {
      writes.push(roomId);
      const ydoc = rooms.get(roomId) ?? new Y.Doc();
      Y.applyUpdate(ydoc, update);
      rooms.set(roomId, ydoc);
    },
    activeUsers: async () => active,
  };
  /** Someone types into the room: an incremental edit on top of what's there. */
  const type = (text: string) => {
    const ydoc = rooms.get(ROOM)!;
    const fragment = ydoc.getXmlFragment("default");
    const element = new Y.XmlElement("paragraph");
    element.insert(0, [new Y.XmlText(text)]);
    fragment.insert(fragment.length, [element]);
  };
  return { room, rooms, writes, type };
}
const text = async (s: RoomStore) => {
  const state = await s.read(ROOM);
  return state ? JSON.stringify(decodeDocument(state)) : null;
};

describe("Moving existing live documents between realtime servers", () => {
  const apply = { apply: true, maxBytes: 1024 * 1024 };

  it("dry-runs by default and copies + verifies with apply", async () => {
    const from = store("old");
    const to = store("new");
    await from.room.write(ROOM, encodeDocument(doc(paragraph("Only in Liveblocks."))));

    expect(await moveRoom(ID, from.room, to.room, { ...apply, apply: false })).toMatchObject({
      status: "would-move",
    });
    expect(to.writes).toHaveLength(0);

    expect(await moveRoom(ID, from.room, to.room, apply)).toMatchObject({ status: "moved" });
    expect(await text(to.room)).toBe(await text(from.room));
    expect(await moveRoom(ID, from.room, to.room, apply)).toMatchObject({ status: "up-to-date" });
  });

  it("merges late edits on a second run without losing edits already made at the target", async () => {
    const from = store("old", 1);
    const to = store("new");
    await from.room.write(ROOM, encodeDocument(doc(paragraph("Start."))));
    expect(await moveRoom(ID, from.room, to.room, apply)).toMatchObject({
      status: "moved",
      activeUsers: 1,
    });
    // Someone still on the old provider and someone on the new server both keep typing.
    from.type("Late at the old provider.");
    to.type("Already on the new server.");

    expect(await moveRoom(ID, from.room, to.room, apply)).toMatchObject({ status: "moved" });
    const merged = (await text(to.room))!;
    for (const words of ["Start.", "Late at the old provider.", "Already on the new server."])
      expect(merged).toContain(words);
  });

  it("seeds from the saved copy only once, never duplicating it", async () => {
    // Like the saved Postgres copy: a fresh Yjs history from the same JSON on every read.
    const saved: RoomStore = {
      name: "saved copy",
      seedOnly: true,
      read: async () => encodeDocument(doc(paragraph("Saved."))),
      write: async () => {},
    };
    const to = store("new");
    expect(await moveRoom(ID, saved, to.room, apply)).toMatchObject({ status: "moved" });
    expect(await moveRoom(ID, saved, to.room, apply)).toMatchObject({
      status: "target-has-document",
    });
    // One paragraph, not two.
    expect(await text(to.room)).toBe(
      JSON.stringify(decodeDocument(encodeDocument(doc(paragraph("Saved."))))),
    );
  });

  it("flags rooms that need a person instead of moving them", async () => {
    const to = store("new");
    const missing = store("old");
    expect(await moveRoom(ID, missing.room, to.room, apply)).toMatchObject({
      status: "missing-source",
    });

    const empty = store("old");
    await empty.room.write(ROOM, Y.encodeStateAsUpdate(new Y.Doc()));
    expect(await moveRoom(ID, empty.room, to.room, apply)).toMatchObject({
      status: "empty-source",
    });

    const big = store("old");
    await big.room.write(ROOM, encodeDocument(doc(paragraph("x".repeat(4096)))));
    expect(await moveRoom(ID, big.room, to.room, { apply: true, maxBytes: 1024 })).toMatchObject({
      status: "too-large",
    });

    const broken: RoomStore = { ...store("old").room, read: async () => new Uint8Array([1, 2, 3]) };
    expect(await moveRoom(ID, broken, to.room, apply)).toMatchObject({ status: "undecodable" });
    expect(to.writes).toHaveLength(0);
  });

  it("reports a target that doesn't keep what was written", async () => {
    const from = store("old");
    await from.room.write(ROOM, encodeDocument(doc(paragraph("Lost on write."))));
    const leaky: RoomStore = { name: "leaky", read: async () => null, write: async () => {} };
    expect(await moveRoom(ID, from.room, leaky, apply)).toMatchObject({ status: "mismatch" });
    const failing: RoomStore = {
      ...leaky,
      write: async () => {
        throw new Error("server down");
      },
    };
    expect(await moveRoom(ID, from.room, failing, apply)).toMatchObject({
      status: "failed",
      detail: "server down",
    });
  });
});
