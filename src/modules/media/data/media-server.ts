import "server-only";
import { mediaService } from "@/modules/media/data/media-service";
import { cloudinaryGateway } from "@/server/cloudinary";
import { getDb } from "@/server/db/client";

export function media(hooks?: Parameters<typeof mediaService>[3]) {
  return mediaService(getDb(), cloudinaryGateway, undefined, hooks);
}
