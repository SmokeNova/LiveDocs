"use client";
import { createRoomContext } from "@realtime/react";
import type { CollaboratorInfo, RoomEvent } from "@/modules/collaboration/types";

/** The room hooks, typed to this app's verified user info and room events. */
export const { RoomProvider, useOthers, useSelf, useEventListener } = createRoomContext<
  Record<string, never>,
  CollaboratorInfo,
  RoomEvent
>();
