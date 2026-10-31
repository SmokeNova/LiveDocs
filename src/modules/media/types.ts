/** Everything the browser needs to send one file straight to Cloudinary. */
export type ImageUploadTicket = {
  cloudName: string;
  publicId: string;
  uploadUrl: string;
  /** Signed form fields, sent alongside `file`. */
  fields: Record<string, string>;
};

/** The image host behind uploads. Tests use an in-memory fake. */
export type MediaGateway = {
  /** False until `CLOUDINARY_URL` is set; cleanup is skipped rather than failing. */
  isConfigured(): boolean;
  /** The configured cloud; throws a 503 `MEDIA_NOT_CONFIGURED` error when unset. */
  cloudName(): string;
  /** Signs upload parameters; throws a 503 `MEDIA_NOT_CONFIGURED` error when unset. */
  signUpload(params: Record<string, string>): {
    cloudName: string;
    apiKey: string;
    signature: string;
  };
  /** Deletes every image whose public ID starts with `prefix`. */
  deleteByPrefix(prefix: string): Promise<void>;
  /** Up to 100 images whose public ID starts with `prefix`, with when each was uploaded. */
  listByPrefix(prefix: string): Promise<{ publicId: string; createdAt: Date }[]>;
  /** Deletes up to 100 images by public ID. */
  deleteImages(publicIds: string[]): Promise<void>;
};
