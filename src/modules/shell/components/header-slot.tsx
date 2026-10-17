"use client";

import type * as React from "react";
import { createPortal } from "react-dom";

import { useHeaderSlotTarget, type SlotName } from "../state/header-slots";

/** Renders a screen's own controls into a region of the app header. */
function HeaderSlot({ name, children }: { name: SlotName; children: React.ReactNode }) {
  const target = useHeaderSlotTarget(name);
  return target ? createPortal(children, target) : null;
}

export { HeaderSlot };
