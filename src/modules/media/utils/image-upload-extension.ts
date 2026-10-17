import { Extension, type Editor } from "@tiptap/core";
import FileHandler from "@tiptap/extension-file-handler";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { ReplaceStep } from "@tiptap/pm/transform";
import { ySyncPluginKey } from "y-prosemirror";
import { IMAGE_MIME_TYPES } from "@/modules/media/constants";
import {
  preloadImage,
  requestImageUpload,
  sendImage,
} from "@/modules/media/data/image-upload-client";
import {
  altFromFilename,
  foreignUploadSource,
  imageDeliveryUrl,
  imageFileError,
} from "@/modules/media/utils/image-paths";
import {
  addUploadPlaceholder,
  removeUploadPlaceholder,
  uploadPlaceholderPlugin,
  uploadPlaceholderPosition,
} from "@/modules/media/utils/upload-placeholder";

type Options = {
  articleId: string;
  /** Shown as a toast; the previews are already gone when this runs. */
  onError: (title: string, description: string) => void;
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

/** One toast per batch: the reason when there's one, a count when several failed. */
function reportFailures(options: Options, failures: { name: string; message: string }[]) {
  if (!failures.length) return;
  const reasons = [...new Set(failures.map((failure) => failure.message))];
  if (failures.length === 1)
    return options.onError("Couldn’t upload an image", `${failures[0].name}: ${reasons[0]}`);
  options.onError(
    `Couldn’t upload ${failures.length} images`,
    reasons.length === 1 ? reasons[0] : "Check each file’s type and size, then try again.",
  );
}

function uploadImages(editor: Editor, options: Options, files: File[], pos?: number) {
  const at = pos ?? editor.state.selection.from;
  const { signal } = editor.storage.imageUpload.controller;
  if (files.length > MAX_FILES_AT_ONCE)
    options.onError(
      `Only ${MAX_FILES_AT_ONCE} images at a time`,
      `The first ${MAX_FILES_AT_ONCE} are uploading.`,
    );
  const failures: { name: string; message: string }[] = [];
  // Every file uploads at once, but each waits for the one before it to land, so the images
  // appear in the order they were picked rather than the order they finish.
  let landed = Promise.resolve();
  for (const file of files.slice(0, MAX_FILES_AT_ONCE)) {
    const problem = imageFileError(file);
    if (problem) {
      failures.push({ name: file.name, message: problem });
      continue;
    }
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
        if (!cancelled(result.error))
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
    if (!editor.isDestroyed) reportFailures(options, failures);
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
      options.onError(
        "Couldn’t copy an image into this article",
        "It still shows from the article it came from, and will disappear if that one is deleted.",
      );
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
