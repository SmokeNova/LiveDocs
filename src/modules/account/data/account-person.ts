import type { Account } from "@/modules/account/types";
import type { Person } from "@/modules/collaboration/types";
import { presenceColorIndex } from "@/modules/collaboration/utils/presence";

export function accountPerson(account: Account): Person {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    image: account.image,
    colorIndex: presenceColorIndex(account.id),
  };
}
