"use client";

import * as React from "react";

type SlotName = "center" | "actions";
type Slots = Record<SlotName, HTMLElement | null>;

type HeaderSlotsValue = {
  slots: Slots;
  register: (name: SlotName, element: HTMLElement | null) => void;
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
  const value = React.useMemo(() => ({ slots, register }), [slots, register]);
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

/** Whether a screen currently fills the slot, so the header can make room for it. */
export function useHeaderSlotFilled(name: SlotName) {
  const { slots } = useHeaderSlots();
  const [filled, setFilled] = React.useState(false);
  React.useEffect(() => {
    const element = slots[name];
    if (!element) return;
    const update = () => setFilled(element.childElementCount > 0);
    update();
    const observer = new MutationObserver(update);
    observer.observe(element, { childList: true });
    return () => observer.disconnect();
  }, [name, slots]);
  return filled;
}

/** The header element a slot renders into; null until the header has mounted. */
export function useHeaderSlotTarget(name: SlotName) {
  return useHeaderSlots().slots[name];
}

export type { SlotName };
