"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import { FULL_PAGE, PageSheet } from "@/components/documents/page-sheet";
import type { TiptapDoc } from "@/shared/contract";
import { editorExtensions } from "@/shared/editor-extensions";
import { StaticContent } from "./static-content";
import { Toolbar } from "./toolbar";

const extensions = [
  ...editorExtensions,
  Placeholder.configure({ placeholder: "Start writing" }),
];

type DocumentEditorProps = {
  documentId: string;
  /** Read once, on mount. Change the `key` to load different content. */
  content: TiptapDoc;
  editable: boolean;
  onChange: (content: TiptapDoc) => void;
};

export function DocumentEditor({
  documentId,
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
    <div className="px-3 sm:px-8">
      {/* Keeps its place without the toolbar, so that the sheet never jumps. */}
      <div className="sticky top-3 z-10 mx-auto min-h-11 w-fit">
        {editable && editor && <Toolbar editor={editor} />}
      </div>
      <PageSheet documentId={documentId} className={FULL_PAGE}>
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          <StaticContent content={content} />
        )}
      </PageSheet>
    </div>
  );
}
