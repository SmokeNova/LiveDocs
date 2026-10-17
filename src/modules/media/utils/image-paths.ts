import type { JSONContent } from "@tiptap/core";
import {
  CLOUDINARY_FOLDER,
  DELIVERY_TRANSFORMATION,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
} from "@/modules/media/constants";

/** Every image of an article shares this prefix, so deleting the article deletes them in one call. */
export const imagePrefix = (articleId: string) => `${CLOUDINARY_FOLDER}/${articleId}/`;

export const imagePublicId = (articleId: string, imageId: string) =>
  `${imagePrefix(articleId)}${imageId}`;

export const imageDeliveryUrl = (cloudName: string, publicId: string, version: number) =>
  `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/${DELIVERY_TRANSFORMATION}/v${version}/${publicId}`;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const UPLOADED = new RegExp(
  `^https://res\\.cloudinary\\.com/[^/]+/image/upload/.*/${CLOUDINARY_FOLDER}/(${UUID})/(${UUID})(?:\\.[a-z0-9]+)?$`,
  "i",
);

/** IDs of this article's uploaded images that the document still shows. */
export function referencedImageIds(content: JSONContent, articleId: string) {
  const ids = new Set<string>();
  const visit = (node: JSONContent) => {
    if (node.type === "image" && typeof node.attrs?.src === "string") {
      const match = UPLOADED.exec(node.attrs.src);
      if (match && match[1].toLowerCase() === articleId.toLowerCase())
        ids.add(match[2].toLowerCase());
    }
    node.content?.forEach(visit);
  };
  visit(content);
  return [...ids];
}

/** Why a file can't be uploaded, or null. Mirrors what Cloudinary will accept. */
export function imageFileError(file: File) {
  if (!IMAGE_MIME_TYPES.includes(file.type)) return "Upload a PNG, JPEG, WebP or GIF image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images can be up to 10 MB.";
  return null;
}

/** A starting alt text from the filename, which the image popover can edit. */
export const altFromFilename = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim()
    .slice(0, 200) || "Image";
