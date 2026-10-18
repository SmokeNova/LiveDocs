/**
 * Kept well under Cloudinary Free's own 10 MB cap to save the monthly credits. The browser checks it
 * before asking for an upload; a signed upload can't carry a size limit, so Cloudinary's cap is the
 * backstop for a client that skips the check.
 */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** No SVG: it can carry script. Cloudinary enforces the format list on signed uploads too. */
export const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const IMAGE_FORMATS = "png,jpg,jpeg,webp,gif";
/** Images an article can hold: the ones its saved copy shows, plus uploads still on their way. */
export const MAX_IMAGES_PER_ARTICLE = 10;
/** Uploads one person can start in 24 hours, across all articles. */
export const MAX_UPLOADS_PER_DAY = 50;
/** An upload this recent may not be in the saved copy yet, so it still holds a slot. */
export const PENDING_UPLOAD_MS = 5 * 60 * 1000;
/** An image the saved document stopped using is deleted after this long (undo can bring it back). */
export const DETACHED_IMAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Uploads younger than this may not be in the document yet, so they are never marked unused. */
export const UPLOAD_GRACE_MS = 60 * 60 * 1000;
/** Applied before Cloudinary stores the file, so originals stay a sensible size. */
export const INCOMING_TRANSFORMATION = "c_limit,w_2560,h_2560";
/** What the document links to: modern format, automatic quality, at most page width at 2x. */
export const DELIVERY_TRANSFORMATION = "f_auto,q_auto,c_limit,w_1600";
export const CLOUDINARY_FOLDER = "livedocs/articles";
