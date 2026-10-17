import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";

/** Disable task controls at node-view creation, including views mounted after content refresh. */
const ReadOnlyTaskItem = TaskItem.extend({
  addNodeView() {
    const createView = this.parent?.();
    if (!createView) return null;
    return (props) => {
      const view = createView(props);
      const input = (view.dom as HTMLElement).querySelector<HTMLInputElement>(
        'input[type="checkbox"]',
      );
      if (input) {
        input.disabled = true;
        input.tabIndex = -1;
      }
      return view;
    };
  },
});

/**
 * Shared server validation/client document schema. Presence is never persisted. Collaborative
 * editors take undo/redo from the Yjs undo manager, which only reverts the local user's edits.
 */
export function documentExtensions(readOnly = false, collaborative = false) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      ...(collaborative ? { undoRedo: false as const } : {}),
      link: {
        autolink: true,
        openOnClick: readOnly,
        HTMLAttributes: { rel: "noopener noreferrer" },
      },
    }),
    TaskList,
    (readOnly ? ReadOnlyTaskItem : TaskItem).configure({
      nested: true,
      onReadOnlyChecked: () => false,
    }),
    TableKit,
    Image.configure({ allowBase64: false }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
  ];
}
