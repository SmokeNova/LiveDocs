/** Cloudinary Free rejects images over 10 MB, so the browser checks the same limit first. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
/** No SVG: it can carry script. Cloudinary enforces the format list on signed uploads too. */
export const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const IMAGE_FORMATS = "png,jpg,jpeg,webp,gif";
/** Images an article can hold (removed images stop counting once the saved copy drops them). */
export const MAX_IMAGES_PER_ARTICLE = 100;
/** Uploads one person can start in 24 hours, across all articles. */
export const MAX_UPLOADS_PER_DAY = 200;
/** An image the saved document stopped using is deleted after this long (undo can bring it back). */
export const DETACHED_IMAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Uploads younger than this may not be in the document yet, so they are never marked unused. */
export const UPLOAD_GRACE_MS = 60 * 60 * 1000;
/** Applied before Cloudinary stores the file, so originals stay a sensible size. */
export const INCOMING_TRANSFORMATION = "c_limit,w_2560,h_2560";
/** What the document links to: modern format, automatic quality, at most page width at 2x. */
export const DELIVERY_TRANSFORMATION = "f_auto,q_auto,c_limit,w_1600";
export const CLOUDINARY_FOLDER = "livedocs/articles";
