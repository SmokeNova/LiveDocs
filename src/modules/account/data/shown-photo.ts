import { avatarPublicId } from "@/modules/account/data/profile-photo";

/** The cloud our uploads go to, from `CLOUDINARY_URL`; null when it isn't set. */
function cloudName() {
  try {
    const url = new URL(process.env.CLOUDINARY_URL?.trim() ?? "");
    return url.protocol === "cloudinary:" && url.hostname ? decodeURIComponent(url.hostname) : null;
  } catch {
    return null;
  }
}

/**
 * A stored photo, only if it's one of this person's own uploads in our cloud. Other people's
 * browsers load it, so an address saved any other way (an older row, a future sign-in provider)
 * is never sent out; initials show instead.
 */
export function shownPhoto(image: string | null | undefined, userId: string) {
  if (!image) return null;
  const cloud = cloudName();
  return cloud && avatarPublicId(image, cloud, userId) ? image : null;
}
