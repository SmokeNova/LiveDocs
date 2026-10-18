"use client";

import * as React from "react";

type SlotName = "center" | "actions";
type Slots = Record<SlotName, HTMLElement | null>;

type HeaderSlotsValue = {
  slots: Slots;
  register: (name: SlotName, element: HTMLElement | null) => void;
  /** How many screens are rendering into each slot right now. */
  filled: Record<SlotName, number>;
  fill: (name: SlotName, change: 1 | -1) => void;
};

const HeaderSlotsContext = React.createContext<HeaderSlotsValue | null>(null);

/**
 * The app header stays mounted across a route's loading and error states; screens such as the
 * editor portal their own controls into it. Portals keep React context, so presence and room
 * hooks work from inside the header.
 */
export function HeaderSlotsProvider({ children }: { children: React.ReactNode }) {
  const [slots, setSlots] = React.useState<Slots>({ center: null, actions: null });
  const register = React.useCallback((name: SlotName, element: HTMLElement | null) => {
    setSlots((current) => (current[name] === element ? current : { ...current, [name]: element }));
  }, []);
  const [filled, setFilled] = React.useState<Record<SlotName, number>>({ center: 0, actions: 0 });
  const fill = React.useCallback((name: SlotName, change: 1 | -1) => {
    setFilled((current) => ({ ...current, [name]: current[name] + change }));
  }, []);
  const value = React.useMemo(
    () => ({ slots, register, filled, fill }),
    [slots, register, filled, fill],
  );
  return <HeaderSlotsContext.Provider value={value}>{children}</HeaderSlotsContext.Provider>;
}

function useHeaderSlots() {
  const value = React.useContext(HeaderSlotsContext);
  if (!value) throw new Error("Header slots must be used inside <HeaderSlotsProvider>");
  return value;
}

/** A ref callback for the header to expose one of its regions. */
export function useHeaderSlotRef(name: SlotName) {
  const { register } = useHeaderSlots();
  return React.useCallback(
    (element: HTMLElement | null) => register(name, element),
    [name, register],
  );
}

/**
 * Whether a screen currently fills the slot, so the header can make room for it. `HeaderSlot`
 * reports this from a layout effect, so the header changes layout in the same frame as the
 * content arrives instead of a frame (or a busy render) later.
 */
export function useHeaderSlotFilled(name: SlotName) {
  return useHeaderSlots().filled[name] > 0;
}

/** Counts a screen's content in the slot for as long as it is rendered there. */
export function useFillHeaderSlot(name: SlotName, active: boolean) {
  const { fill } = useHeaderSlots();
  React.useLayoutEffect(() => {
    if (!active) return;
    fill(name, 1);
    return () => fill(name, -1);
  }, [name, active, fill]);
}

/** The header element a slot renders into; null until the header has mounted. */
export function useHeaderSlotTarget(name: SlotName) {
  return useHeaderSlots().slots[name];
}

export type { SlotName };
