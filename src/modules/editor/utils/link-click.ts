import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { safeDocumentUrl } from "@/modules/editor/utils/document-url";

/** Opens a link in a new tab, never with access to this page. */
export function openLink(href: string) {
  if (safeDocumentUrl(href)) window.open(href, "_blank", "noopener,noreferrer");
}

/**
 * While editing, a plain click places the cursor in a link; Ctrl-click (⌘-click on a Mac) opens
 * it, the way editors usually behave.
 */
export const LinkClick = Extension.create({
  name: "linkClick",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("linkClick"),
        props: {
          handleClick: (view, _pos, event) => {
            if (event.button !== 0 || !(event.ctrlKey || event.metaKey)) return false;
            // The selection hasn't moved to the click yet, so read the link that was clicked.
            const href = (event.target as Element | null)
              ?.closest?.("a[href]")
              ?.getAttribute("href");
            if (!href || !view.editable) return false;
            event.preventDefault();
            openLink(href);
            return true;
          },
        },
      }),
    ];
  },
});
