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
  `^https://res\\.cloudinary\\.com/([^/]+)/image/upload/(?:.*/)?${CLOUDINARY_FOLDER}/(${UUID})/(${UUID})(?:\\.[a-z0-9]+)?$`,
  "i",
);

/** The cloud, article and image behind one of our Cloudinary delivery URLs, or null. */
export function parseUploadedImage(src: string) {
  const match = UPLOADED.exec(src);
  if (!match) return null;
  return {
    cloudName: match[1],
    articleId: match[2].toLowerCase(),
    imageId: match[3].toLowerCase(),
  };
}

/**
 * The original of an image uploaded to a different article, for copying into this one. Images are
 * deleted with their own article, so a pasted copy that kept the other article's URL would break.
 */
export function foreignUploadSource(src: string, articleId: string) {
  const image = parseUploadedImage(src);
  if (!image || image.articleId === articleId.toLowerCase()) return null;
  return `https://res.cloudinary.com/${image.cloudName}/image/upload/${imagePublicId(image.articleId, image.imageId)}`;
}

/** IDs of this article's uploaded images that the document still shows. */
export function referencedImageIds(content: JSONContent, articleId: string) {
  const ids = new Set<string>();
  const visit = (node: JSONContent) => {
    if (node.type === "image" && typeof node.attrs?.src === "string") {
      const image = parseUploadedImage(node.attrs.src);
      if (image && image.articleId === articleId.toLowerCase()) ids.add(image.imageId);
    }
    node.content?.forEach(visit);
  };
  visit(content);
  return [...ids];
}

/** Why a file can't be uploaded, or null. Mirrors what Cloudinary will accept. */
export function imageFileError(file: File) {
  if (!IMAGE_MIME_TYPES.includes(file.type)) return "Upload a PNG, JPEG, WebP or GIF image.";
  if (file.size > MAX_IMAGE_BYTES)
    return `Images can be up to ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`;
  return null;
}

/** A starting alt text from the filename, which the image popover can edit. */
export const altFromFilename = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim()
    .slice(0, 200) || "Image";
