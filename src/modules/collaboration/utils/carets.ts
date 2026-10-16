/**
 * Remote caret/selection rendering for the Tiptap collaboration caret. Awareness fields are
 * written by other clients, so the colour must be one of our presence tokens and the name is
 * only ever inserted as text.
 */
type CaretUser = { name?: unknown; color?: unknown };

const TOKEN = /^var\(--color-collab-[1-8]\)$/;
const safeColor = (color: unknown) =>
  typeof color === "string" && TOKEN.test(color) ? color : "var(--color-collab-1)";
const safeName = (name: unknown) =>
  typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : "Collaborator";

export const caretOptions = {
  render(user: CaretUser) {
    const caret = document.createElement("span");
    caret.className = "collaboration-carets__caret";
    caret.style.setProperty("--presence", safeColor(user.color));
    const label = document.createElement("span");
    label.className = "collaboration-carets__label";
    label.textContent = safeName(user.name);
    caret.append(label);
    return caret;
  },
  selectionRender(user: CaretUser) {
    return {
      class: "collaboration-carets__selection",
      style: `--presence: ${safeColor(user.color)}`,
    };
  },
};
