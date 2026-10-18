import { Extension, type Editor } from "@tiptap/core";
import FileHandler from "@tiptap/extension-file-handler";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { ReplaceStep } from "@tiptap/pm/transform";
import { ySyncPluginKey } from "y-prosemirror";
import { IMAGE_MIME_TYPES } from "@/modules/media/constants";
import {
  isUploadLimit,
  preloadImage,
  requestImageUpload,
  sendImage,
  type UploadRequestError,
} from "@/modules/media/data/image-upload-client";
import {
  altFromFilename,
  foreignUploadSource,
  imageDeliveryUrl,
  imageFileError,
} from "@/modules/media/utils/image-paths";
import {
  uploadFailureToast,
  uploadLimitToast,
  type UploadError,
  type UploadFailure,
} from "@/modules/media/utils/upload-failures";
import {
  addUploadPlaceholder,
  removeUploadPlaceholder,
  uploadPlaceholderPlugin,
  uploadPlaceholderPosition,
} from "@/modules/media/utils/upload-placeholder";

type Options = {
  articleId: string;
  /** Shown as a toast; the previews are already gone when this runs. */
  onError: (error: UploadError) => void;
};

type ImageUploadStorage = {
  /** Aborted when the editor closes, so leaving an article stops its uploads. */
  controller: AbortController;
  /** Sources being copied in from other articles, so one paste copies each image once. */
  copying: Set<string>;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageUpload: {
      /** Uploads image files and inserts them at `pos` (default: the cursor). */
      uploadImages: (files: File[], pos?: number) => ReturnType;
    };
  }
  interface Storage {
    imageUpload: ImageUploadStorage;
  }
}

const MAX_FILES_AT_ONCE = 10;
/** Marks the URL swap in Yjs. The undo manager doesn't track this origin. */
const COPY_ORIGIN = { name: "imageUpload.copy" };

type YImage = {
  nodeName: string;
  getAttribute(name: string): unknown;
  setAttribute(name: string, value: string): void;
};
type SyncState = {
  doc: { transact(fn: () => void, origin: unknown): void };
  type: { createTreeWalker(filter: (node: YImage) => boolean): Iterable<YImage> };
} | null;
const cancelled = (error: unknown) => error instanceof DOMException && error.name === "AbortError";
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "The image couldn’t be uploaded.";

/** The local preview: the picked file, dimmed, with a progress bar fed through a custom property. */
function previewElement(src: string, name: string) {
  const root = document.createElement("span");
  root.contentEditable = "false";
  root.setAttribute("role", "status");
  root.setAttribute("aria-label", `Uploading ${name}`);
  root.className = "relative my-6 block w-fit max-w-full overflow-hidden rounded-lg bg-white/4";
  root.style.setProperty("--upload-progress", "0%");
  const image = document.createElement("img");
  image.src = src;
  image.alt = "";
  image.className = "m-0! block max-h-96 max-w-full opacity-50";
  const label = document.createElement("span");
  label.textContent = "Uploading…";
  label.className =
    "bg-void/80 text-meta text-bone absolute top-3 left-3 rounded-full px-2.5 py-1 font-medium";
  const track = document.createElement("span");
  track.className = "absolute inset-x-0 bottom-0 h-1 bg-white/10";
  const bar = document.createElement("span");
  bar.className =
    "bg-signal block h-full w-(--upload-progress) transition-[width] duration-(--duration-fast) motion-reduce:transition-none";
  track.append(bar);
  root.append(image, label, track);
  return root;
}

/** Uploads one file to Cloudinary and resolves with its delivery URL, once the browser has it. */
async function upload(
  articleId: string,
  file: File | string,
  signal: AbortSignal,
  element?: HTMLElement,
) {
  const ticket = await requestImageUpload(articleId, signal);
  const { version } = await sendImage(
    ticket,
    file,
    (fraction) => element?.style.setProperty("--upload-progress", `${Math.round(fraction * 100)}%`),
    signal,
  );
  const src = imageDeliveryUrl(ticket.cloudName, ticket.publicId, version);
  await preloadImage(src);
  return src;
}

function report(options: Options, error: UploadError | null) {
  if (error) options.onError(error);
}

function uploadImages(editor: Editor, options: Options, files: File[], pos?: number) {
  const at = pos ?? editor.state.selection.from;
  const { signal } = editor.storage.imageUpload.controller;
  if (files.length > MAX_FILES_AT_ONCE)
    options.onError({
      title: `Only ${MAX_FILES_AT_ONCE} images at a time`,
      description: `The first ${MAX_FILES_AT_ONCE} are uploading.`,
      key: "upload-limit",
    });
  const picked = files.slice(0, MAX_FILES_AT_ONCE);
  // Wrong types and sizes are known before any request, so they're reported straight away.
  const rejected: UploadFailure[] = [];
  const accepted = picked.filter((file) => {
    const problem = imageFileError(file);
    if (problem) rejected.push({ name: file.name, message: problem });
    return !problem;
  });
  report(options, uploadFailureToast(rejected, "upload-rejected"));
  const failures: UploadFailure[] = [];
  const limited: UploadRequestError[] = [];
  // Every file uploads at once, but each waits for the one before it to land, so the images
  // appear in the order they were picked rather than the order they finish.
  let landed = Promise.resolve();
  for (const file of accepted) {
    const id = crypto.randomUUID();
    const preview = URL.createObjectURL(file);
    const element = previewElement(preview, file.name);
    addUploadPlaceholder(editor.view, { id, pos: at, element });
    const uploaded = upload(options.articleId, file, signal, element).then(
      (src) => ({ src }),
      (error: unknown) => ({ error }),
    );
    landed = landed.then(async () => {
      const result = await uploaded;
      URL.revokeObjectURL(preview);
      if (editor.isDestroyed) return;
      if ("error" in result) {
        editor.view.dispatch(removeUploadPlaceholder(editor.state.tr, id));
        if (isUploadLimit(result.error)) limited.push(result.error);
        else if (!cancelled(result.error))
          failures.push({ name: file.name, message: messageOf(result.error) });
        return;
      }
      const target = uploadPlaceholderPosition(editor.state, id);
      editor
        .chain()
        .command(({ tr }) => {
          removeUploadPlaceholder(tr, id);
          return true;
        })
        .insertContentAt(
          target ?? editor.state.selection.from,
          { type: "image", attrs: { src: result.src, alt: altFromFilename(file.name) } },
          // The writer may have moved on while it uploaded; leave their cursor where it is.
          { updateSelection: false },
        )
        .run();
    });
  }
  void landed.then(() => {
    if (editor.isDestroyed) return;
    // The last refusal is the one that stopped the batch (an article fills before a day runs out).
    const last = limited.at(-1);
    if (last) report(options, uploadLimitToast(last.code!, last.message, limited.length));
    report(options, uploadFailureToast(failures, "upload-failed"));
  });
}

/**
 * Pasted or dropped content can carry an image uploaded to another article. Cloudinary copies it
 * into this article's folder, then every node using the old URL switches to the copy, so the image
 * survives the other article being deleted.
 */
async function copyIntoArticle(editor: Editor, options: Options, src: string, source: string) {
  const { copying, controller } = editor.storage.imageUpload;
  if (copying.has(src)) return;
  copying.add(src);
  try {
    const copy = await upload(options.articleId, source, controller.signal);
    if (editor.isDestroyed) return;
    const sync = ySyncPluginKey.getState(editor.state) as SyncState;
    if (!sync) return;
    // Changed on the shared elements themselves, not through a ProseMirror step: a replaced node
    // would be a new element that undoing the paste no longer removes. Undo skips the swap.
    const images = [
      ...sync.type.createTreeWalker(
        (node) => node.nodeName === "image" && node.getAttribute("src") === src,
      ),
    ];
    sync.doc.transact(() => {
      for (const image of images) image.setAttribute("src", copy);
    }, COPY_ORIGIN);
  } catch (error) {
    if (!cancelled(error) && !editor.isDestroyed)
      // One paste can carry several images; their failures share a toast instead of stacking.
      options.onError({
        title: "Couldn’t copy an image into this article",
        description:
          "It still shows from the article it came from, and will disappear if that one is deleted.",
        key: "image-copy",
      });
  } finally {
    copying.delete(src);
  }
}

function foreignImagesPlugin(editor: Editor, options: Options) {
  return new Plugin({
    key: new PluginKey("foreignImages"),
    appendTransaction(transactions) {
      const found = new Map<string, string>();
      for (const tr of transactions) {
        const event = tr.getMeta("uiEvent");
        if (event !== "paste" && event !== "drop") continue;
        for (const step of tr.steps) {
          if (!(step instanceof ReplaceStep)) continue;
          step.slice.content.descendants((node) => {
            const src = node.type.name === "image" ? String(node.attrs.src ?? "") : "";
            const source = src ? foreignUploadSource(src, options.articleId) : null;
            if (source) found.set(src, source);
          });
        }
      }
      // Copying needs the view, which is mid-update here; start just after it settles.
      if (found.size)
        queueMicrotask(() => {
          for (const [src, source] of found) void copyIntoArticle(editor, options, src, source);
        });
      return null;
    },
  });
}

/** Toolbar uploads, plus pasting and dropping image files into the editor (Owner/Editor only). */
export const ImageUpload = Extension.create<Options, ImageUploadStorage>({
  name: "imageUpload",
  addOptions: () => ({ articleId: "", onError: () => undefined }),
  addStorage: () => ({ controller: new AbortController(), copying: new Set() }),
  onDestroy() {
    this.storage.controller.abort();
  },
  addProseMirrorPlugins() {
    return [uploadPlaceholderPlugin(), foreignImagesPlugin(this.editor, this.options)];
  },
  addExtensions() {
    return [
      FileHandler.configure({
        allowedMimeTypes: IMAGE_MIME_TYPES,
        onDrop: (editor, files, pos) => uploadImages(editor, this.options, files, pos),
        // Copied web content carries HTML with the image's own URL; the normal paste keeps it.
        onPaste: (editor, files, html) => {
          if (!html) uploadImages(editor, this.options, files);
        },
      }),
    ];
  },
  addCommands() {
    return {
      uploadImages:
        (files, pos) =>
        ({ editor }) => {
          uploadImages(editor, this.options, files, pos);
          return true;
        },
    };
  },
});
