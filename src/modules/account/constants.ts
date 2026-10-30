/** Every profile photo lives under the owner's folder, so deleting the account deletes them in one call. */
export const AVATAR_FOLDER = "livedocs/avatars";
/** Applied before Cloudinary stores the file: nobody needs a profile photo larger than this. */
export const AVATAR_INCOMING_TRANSFORMATION = "c_limit,w_1024,h_1024";
/** What avatars show: a square crop centred on a face, small, modern format. */
export const AVATAR_DELIVERY_TRANSFORMATION = "c_fill,g_face,w_256,h_256,f_auto,q_auto";
