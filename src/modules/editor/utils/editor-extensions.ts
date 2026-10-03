import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";

/** Shared server validation/client document schema. Presence is never persisted. */
export function documentExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: { autolink: true, openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer" } },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit,
    Image.configure({ allowBase64: false }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
  ];
}
