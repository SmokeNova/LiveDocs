import { AVATAR_DELIVERY_TRANSFORMATION } from "@/modules/account/constants";

/** The URL avatars show for an uploaded photo; the server accepts only this exact shape. */
export const avatarDeliveryUrl = (cloudName: string, publicId: string, version: number) =>
  `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${AVATAR_DELIVERY_TRANSFORMATION}/v${version}/${publicId}`;
