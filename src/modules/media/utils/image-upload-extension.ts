import { Extension, type Editor } from "@tiptap/core";
import FileHandler from "@tiptap/extension-file-handler";
import { IMAGE_MIME_TYPES } from "@/modules/media/constants";
import {
  preloadImage,
  requestImageUpload,
  sendImage,
} from "@/modules/media/data/image-upload-client";
import {
  altFromFilename,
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
  /** Shown as a toast; the preview is already gone when this runs. */
  onError: (message: string) => void;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    imageUpload: {
      /** Uploads image files and inserts them at `pos` (default: the cursor). */
      uploadImages: (files: File[], pos?: number) => ReturnType;
    };
  }
}

const MAX_FILES_AT_ONCE = 10;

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

async function uploadOne(editor: Editor, options: Options, file: File, pos: number) {
  const problem = imageFileError(file);
  if (problem) return options.onError(problem);
  const id = crypto.randomUUID();
  const preview = URL.createObjectURL(file);
  const element = previewElement(preview, file.name);
  addUploadPlaceholder(editor.view, { id, pos, element });
  try {
    const ticket = await requestImageUpload(options.articleId);
    const { version } = await sendImage(ticket, file, (fraction) =>
      element.style.setProperty("--upload-progress", `${Math.round(fraction * 100)}%`),
    );
    const src = imageDeliveryUrl(ticket.cloudName, ticket.publicId, version);
    await preloadImage(src);
    if (editor.isDestroyed) return;
    const at = uploadPlaceholderPosition(editor.state, id);
    editor
      .chain()
      .command(({ tr }) => {
        removeUploadPlaceholder(tr, id);
        return true;
      })
      .insertContentAt(
        at ?? editor.state.selection.from,
        { type: "image", attrs: { src, alt: altFromFilename(file.name) } },
        // The writer may have moved on while it uploaded; leave their cursor where it is.
        { updateSelection: false },
      )
      .run();
  } catch (error) {
    if (!editor.isDestroyed) editor.view.dispatch(removeUploadPlaceholder(editor.state.tr, id));
    options.onError(error instanceof Error ? error.message : "The image couldn’t be uploaded.");
  } finally {
    URL.revokeObjectURL(preview);
  }
}

function uploadImages(editor: Editor, options: Options, files: File[], pos?: number) {
  const at = pos ?? editor.state.selection.from;
  if (files.length > MAX_FILES_AT_ONCE)
    options.onError(`Upload up to ${MAX_FILES_AT_ONCE} images at a time.`);
  for (const file of files.slice(0, MAX_FILES_AT_ONCE)) void uploadOne(editor, options, file, at);
}

/** Toolbar uploads, plus pasting and dropping image files into the editor (Owner/Editor only). */
export const ImageUpload = Extension.create<Options>({
  name: "imageUpload",
  addOptions: () => ({ articleId: "", onError: () => undefined }),
  addProseMirrorPlugins: () => [uploadPlaceholderPlugin()],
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
