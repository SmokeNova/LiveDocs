import type { Account } from "@/modules/account/types";
import type { Person, PresenceColorIndex } from "@/modules/collaboration/types";

export function accountPerson(account: Account): Person {
  const hash = [...account.id].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    0,
  );
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    colorIndex: ((hash % 8) + 1) as PresenceColorIndex,
  };
}
