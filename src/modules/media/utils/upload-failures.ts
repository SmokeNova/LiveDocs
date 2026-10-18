export type UploadFailure = { name: string; message: string };

/** What the editor shows as an error toast. A repeated `key` replaces the last toast. */
export type UploadError = { title: string; description: string; key?: string };

/** One toast for a group of failed files: the reason when there's one, a count when several. */
export function uploadFailureToast(failures: UploadFailure[], key: string): UploadError | null {
  if (!failures.length) return null;
  const reasons = [...new Set(failures.map((failure) => failure.message))];
  if (failures.length === 1)
    return {
      title: "Couldn’t upload an image",
      description: `${failures[0].name}: ${reasons[0]}`,
      key,
    };
  return {
    title: `Couldn’t upload ${failures.length} images`,
    description:
      reasons.length === 1 ? reasons[0] : "Check each file’s type and size, then try again.",
    key,
  };
}

/**
 * Uploads a limit refused share one toast: the limit matters more than the filenames. `count` is
 * how many images from this batch didn't go in.
 */
export function uploadLimitToast(code: string, message: string, count: number): UploadError {
  return {
    title: code === "UPLOAD_LIMIT" ? "Daily upload limit reached" : "Image limit reached",
    description: count > 1 ? `${message} ${count} images weren’t added.` : message,
    key: "image-limit",
  };
}
