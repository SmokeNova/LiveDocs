/** Every profile photo lives under the owner's folder, so deleting the account deletes them in one call. */
export const AVATAR_FOLDER = "livedocs/avatars";
/** Applied before Cloudinary stores the file: nobody needs a profile photo larger than this. */
export const AVATAR_INCOMING_TRANSFORMATION = "c_limit,w_1024,h_1024";
/** Upload tickets per person per day: plenty for trying a few photos, small enough that a script
 * can't fill the media account. Unsaved uploads are deleted the next time a photo is saved. */
export const PHOTO_UPLOADS_PER_DAY = 20;
/** What avatars show: a square crop centred on a face, small, modern format. */
export const AVATAR_DELIVERY_TRANSFORMATION = "c_fill,g_face,w_256,h_256,f_auto,q_auto";
