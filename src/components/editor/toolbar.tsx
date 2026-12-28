import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";

const HEADING_LEVELS = [1, 2, 3] as const;

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Turns a Tiptap shortcut such as "Mod-Shift-8" into what the keyboard shows. */
function formatShortcut(shortcut: string) {
  const symbols: Record<string, string> = isApple()
    ? { Mod: "⌘", Shift: "⇧", Alt: "⌥" }
    : { Mod: "Ctrl", Shift: "Shift", Alt: "Alt" };
  return shortcut
    .split("-")
    .map((key) => symbols[key] ?? key)
    .join(isApple() ? "" : "+");
}

export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      headingLevel:
        HEADING_LEVELS.find((level) => editor.isActive("heading", { level })) ??
        0,
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  function setTextStyle(value: number) {
    const level = HEADING_LEVELS.find((candidate) => candidate === value);
    const chain = editor.chain().focus();
    if (level) chain.setHeading({ level }).run();
    else chain.setParagraph().run();
  }

  return (
    <div
      role="group"
      aria-label="Formatting"
      className="paper flex animate-appear flex-wrap items-center gap-0.5 rounded-lg p-1 shadow-sheet"
    >
      <select
        aria-label="Text style"
        title={`Text style (headings: ${formatShortcut("Mod-Alt-1")} to ${formatShortcut("3")})`}
        value={state.headingLevel}
        onChange={(event) => setTextStyle(Number(event.target.value))}
        className="h-8 rounded-md bg-transparent px-2 text-sm font-medium transition-colors duration-200 hover:bg-hover sm:h-9"
      >
        <option value={0}>Body text</option>
        {HEADING_LEVELS.map((level) => (
          <option key={level} value={level}>
            Heading {level}
          </option>
        ))}
      </select>
      <Divider />
      <ToolbarButton
        label="Bold"
        shortcut="Mod-B"
        pressed={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <span className="font-document font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        shortcut="Mod-I"
        pressed={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <span className="font-document italic">I</span>
      </ToolbarButton>
      <ToolbarButton
        label="Underline"
        shortcut="Mod-U"
        pressed={state.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <span className="font-document underline underline-offset-2">U</span>
      </ToolbarButton>
      <Divider />
      <ToolbarButton
        label="Bulleted list"
        shortcut="Mod-Shift-8"
        pressed={state.bulletList}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <Icon>
          <path d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01" />
        </Icon>
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        shortcut="Mod-Shift-7"
        pressed={state.orderedList}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <Icon>
          <path d="M8 5h9M8 10h9M8 15h9M2.5 4 3.75 3v4.5M2.5 13h2.25L2.5 16.5h2.5" />
        </Icon>
      </ToolbarButton>
      <Divider />
      <ToolbarButton
        label="Undo"
        shortcut="Mod-Z"
        disabled={!state.canUndo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Icon>
          <path d="M7 4 3 8l4 4M3 8h9a5 5 0 0 1 0 10h-2" />
        </Icon>
      </ToolbarButton>
      <ToolbarButton
        label="Redo"
        shortcut="Mod-Shift-Z"
        disabled={!state.canRedo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Icon>
          <path d="m13 4 4 4-4 4M17 8H8a5 5 0 0 0 0 10h2" />
        </Icon>
      </ToolbarButton>
    </div>
  );
}

function ToolbarButton({
  label,
  shortcut,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={`${label} (${formatShortcut(shortcut)})`}
      disabled={disabled}
      // Pressing a button would otherwise move focus and drop the selection.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-md transition duration-200 hover:bg-hover active:scale-95 disabled:opacity-35 disabled:hover:bg-transparent aria-pressed:bg-blade sm:size-9"
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px bg-rule max-sm:hidden" />;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="size-5 fill-none stroke-current stroke-[1.6]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
