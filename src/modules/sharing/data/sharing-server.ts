import "server-only";
import { collaborationRooms } from "@/modules/collaboration/data/collaboration-server";
import { sharingService } from "@/modules/sharing/data/sharing-service";
import { getDb } from "@/server/db/client";
import { invitationMail } from "@/server/email/invitation-email";
export function sharingFor(actorId: string) {
  return sharingService(getDb(), actorId, invitationMail, collaborationRooms);
}
