import "server-only";
import { sharingService } from "@/modules/sharing/data/sharing-service";
import { getDb } from "@/server/db/client";
import { invitationMailConfiguration } from "@/server/email/invitation-email";
export function sharingFor(actorId: string) {
  return sharingService(getDb(), actorId, invitationMailConfiguration);
}
