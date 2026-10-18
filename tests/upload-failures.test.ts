import { describe, expect, it } from "vitest";
import { uploadFailureToast, uploadLimitToast } from "@/modules/media/utils/upload-failures";

describe("upload failure toasts", () => {
  it("shows nothing when every file worked", () => {
    expect(uploadFailureToast([], "upload-failed")).toBeNull();
  });

  it("names the file and the reason for a single failure", () => {
    expect(
      uploadFailureToast([{ name: "cat.gif", message: "Use PNG, JPEG or WebP." }], "rejected"),
    ).toEqual({
      title: "Couldn’t upload an image",
      description: "cat.gif: Use PNG, JPEG or WebP.",
      key: "rejected",
    });
  });

  it("summarises a batch in one toast, with the shared reason when there is one", () => {
    const tooBig = "Images can be up to 5 MB.";
    expect(
      uploadFailureToast(
        [
          { name: "a.png", message: tooBig },
          { name: "b.png", message: tooBig },
        ],
        "rejected",
      ),
    ).toEqual({ title: "Couldn’t upload 2 images", description: tooBig, key: "rejected" });
    expect(
      uploadFailureToast(
        [
          { name: "a.png", message: tooBig },
          { name: "b.gif", message: "Use PNG, JPEG or WebP." },
          { name: "c.png", message: tooBig },
        ],
        "rejected",
      ),
    ).toEqual({
      title: "Couldn’t upload 3 images",
      description: "Check each file’s type and size, then try again.",
      key: "rejected",
    });
  });

  it("gives limit refusals their own toast with the server's reason", () => {
    const full = "An article can hold up to 10 images. Remove one to add another.";
    expect(uploadLimitToast("IMAGE_LIMIT", full, 1)).toEqual({
      title: "Image limit reached",
      description: full,
      key: "image-limit",
    });
    expect(uploadLimitToast("UPLOAD_LIMIT", "Try again tomorrow.", 3)).toEqual({
      title: "Daily upload limit reached",
      description: "Try again tomorrow. 3 images weren’t added.",
      key: "image-limit",
    });
  });
});
