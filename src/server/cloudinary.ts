import "server-only";
import { v2 as cloudinary } from "cloudinary";
import type { MediaGateway } from "@/modules/media/types";
import { AppError } from "@/server/errors";

type Credentials = { cloudName: string; apiKey: string; apiSecret: string };
let configured: Credentials | undefined;
// Cleanup runs after a request's own work; a slow API must not hold the response for long.
const TIMEOUT_MS = 10_000;

/** Reads `CLOUDINARY_URL` (`cloudinary://<api_key>:<api_secret>@<cloud_name>`). */
function credentials(): Credentials {
  if (configured) return configured;
  let parsed: URL | undefined;
  try {
    parsed = new URL(process.env.CLOUDINARY_URL?.trim() ?? "");
  } catch {}
  // Never echo the configured value in diagnostics.
  if (
    parsed?.protocol !== "cloudinary:" ||
    !parsed.username ||
    !parsed.password ||
    !parsed.hostname
  )
    throw new AppError(
      503,
      "MEDIA_NOT_CONFIGURED",
      "Image uploads are not configured. See docs/MEDIA_SETUP.md.",
    );
  configured = {
    cloudName: decodeURIComponent(parsed.hostname),
    apiKey: decodeURIComponent(parsed.username),
    apiSecret: decodeURIComponent(parsed.password),
  };
  cloudinary.config({
    cloud_name: configured.cloudName,
    api_key: configured.apiKey,
    api_secret: configured.apiSecret,
    secure: true,
  });
  return configured;
}

export const cloudinaryGateway: MediaGateway = {
  isConfigured() {
    try {
      credentials();
      return true;
    } catch {
      return false;
    }
  },
  cloudName() {
    return credentials().cloudName;
  },
  signUpload(params) {
    const { cloudName, apiKey, apiSecret } = credentials();
    return { cloudName, apiKey, signature: cloudinary.utils.api_sign_request(params, apiSecret) };
  },
  async deleteByPrefix(prefix) {
    credentials();
    // Each call removes up to 1,000 files (and their derived versions); an article holds far fewer.
    let cursor: string | undefined;
    for (let page = 0; page < 5; page++) {
      const result = await cloudinary.api.delete_resources_by_prefix(prefix, {
        timeout: TIMEOUT_MS,
        ...(cursor ? { next_cursor: cursor } : {}),
      });
      cursor = result.partial ? result.next_cursor : undefined;
      if (!cursor) return;
    }
  },
  async listByPrefix(prefix) {
    credentials();
    const result = await cloudinary.api.resources({
      type: "upload",
      prefix,
      max_results: 100,
      timeout: TIMEOUT_MS,
    });
    return (result.resources as { public_id: string; created_at: string }[]).map((file) => ({
      publicId: file.public_id,
      createdAt: new Date(file.created_at),
    }));
  },
  async deleteImages(publicIds) {
    credentials();
    await cloudinary.api.delete_resources(publicIds, { timeout: TIMEOUT_MS });
  },
};
