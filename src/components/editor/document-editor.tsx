"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import type { TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { Toolbar } from "./toolbar";

const extensions = [
  ...editorExtensions,
  Placeholder.configure({ placeholder: "Start writing" }),
];

type DocumentEditorProps = {
  /** Read once, on mount. Change the `key` to load different content. */
  content: TiptapDoc;
  editable: boolean;
  onChange: (content: TiptapDoc) => void;
};

export function DocumentEditor({
  content,
  editable,
  onChange,
}: DocumentEditorProps) {
  const editor = useEditor({
    extensions,
    content,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "document-content min-h-[60vh]",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Document content",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as TiptapDoc),
  });

  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  return (
    <div>
      {editable && (
        <div className="sticky top-0 z-10 min-h-12 border-b border-rule bg-page">
          {editor && <Toolbar editor={editor} />}
        </div>
      )}
      <div className="mx-auto max-w-3xl sm:px-8 sm:py-12">
        <div className="min-h-[60vh] bg-page px-5 py-8 sm:crop-marks sm:px-16 sm:py-16">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
