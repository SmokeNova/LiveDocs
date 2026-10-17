import "server-only";
import { mediaService } from "@/modules/media/data/media-service";
import { cloudinaryGateway } from "@/server/cloudinary";
import { getDb } from "@/server/db/client";

export function media() {
  return mediaService(getDb(), cloudinaryGateway);
}
