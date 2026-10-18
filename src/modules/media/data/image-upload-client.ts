import type { ImageUploadTicket } from "@/modules/media/types";

/** Our server refused the upload; `code` tells a limit apart from other failures. */
export class UploadRequestError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
  ) {
    super(message);
  }
}

/** The article or the person ran out of uploads: the image never left the browser. */
export const isUploadLimit = (error: unknown): error is UploadRequestError =>
  error instanceof UploadRequestError &&
  (error.code === "IMAGE_LIMIT" || error.code === "UPLOAD_LIMIT");

/** Asks our server for a signed upload into this article's folder (Owner/Editor only). */
export async function requestImageUpload(articleId: string, signal?: AbortSignal) {
  const response = await fetch(`/api/articles/${articleId}/images`, { method: "POST", signal });
  if (!response.ok) {
    let body: { error?: { code?: string; message?: string } } = {};
    try {
      body = (await response.json()) as typeof body;
    } catch {
      // Not our JSON (a proxy or an outage page); the generic message below covers it.
    }
    throw new UploadRequestError(
      body.error?.message ?? "Couldn’t start the upload.",
      body.error?.code ?? null,
    );
  }
  return (await response.json()) as ImageUploadTicket;
}

/**
 * Sends the file straight to Cloudinary. XHR rather than fetch because it reports upload progress.
 * `file` may also be an https URL, which Cloudinary fetches itself (copying an image between
 * articles). Resolves with the stored version, which the delivery URL needs.
 */
export function sendImage(
  ticket: ImageUploadTicket,
  file: File | string,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
) {
  return new Promise<{ version: number }>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Upload cancelled", "AbortError"));
    const form = new FormData();
    for (const [key, value] of Object.entries(ticket.fields)) form.append(key, value);
    form.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", ticket.uploadUrl);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      const body = xhr.response as {
        public_id?: string;
        version?: number;
        error?: { message?: string };
      } | null;
      if (xhr.status === 200 && body?.public_id === ticket.publicId && body.version)
        return resolve({ version: body.version });
      reject(new Error(body?.error?.message ?? "The image couldn’t be uploaded."));
    };
    xhr.onerror = () => reject(new Error("The upload was interrupted. Check your connection."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}

/** Waits until the browser has the delivered image, so swapping in the node doesn't flash. */
export async function preloadImage(src: string) {
  const image = new Image();
  image.src = src;
  await Promise.race([
    image.decode().catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 8_000)),
  ]);
}
