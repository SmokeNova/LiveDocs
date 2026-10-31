import Image from "@tiptap/extension-image";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ImageNodeView } from "@/modules/editor/components/image-node-view";

/**
 * The document's image node with remove and alt-text actions, for editors only. Same name, schema
 * and attributes as the shared extension, so saved documents and the server never see a difference.
 */
export const EditableImage = Image.extend({
  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
}).configure({ allowBase64: false });
