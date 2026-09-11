"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { markdown } from "@codemirror/lang-markdown";

export type MarkdownEditorHandle = {
  /** Replaces the selection with `text`, or wraps it when `text` contains `$SEL`. */
  insert: (text: string) => void;
};

export type ImageUploadResult = { filename: string } | { error: string };

let pasteCounter = 0;

/** Finds `placeholder` in the current doc and replaces it, wherever the cursor has moved since. */
function replacePlaceholder(view: EditorView, placeholder: string, replacement: string) {
  const doc = view.state.doc.toString();
  const at = doc.indexOf(placeholder);
  if (at === -1) return;
  view.dispatch({ changes: { from: at, to: at + placeholder.length, insert: replacement } });
}

const theme = EditorView.theme({
  "&": { fontSize: "0.85rem", height: "100%", background: "var(--bg)", color: "var(--text)" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), monospace", lineHeight: "1.6" },
  ".cm-content": { caretColor: "var(--orange)" },
  ".cm-gutters": { background: "var(--bg-card)", color: "var(--text-muted)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { background: "var(--bg-hover)" },
  "&.cm-focused": { outline: "none" },
});

type Props = {
  initial: string;
  onChange: (value: string) => void;
  onImageUpload?: (file: File) => Promise<ImageUploadResult>;
};

const MarkdownEditor = forwardRef<MarkdownEditorHandle, Props>(
  function MarkdownEditor({ initial, onChange, onImageUpload }, ref) {
    const host = useRef<HTMLDivElement>(null);
    const view = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);
    const onImageUploadRef = useRef(onImageUpload);

    useEffect(() => {
      onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
      onImageUploadRef.current = onImageUpload;
    }, [onImageUpload]);

    useEffect(() => {
      const v = new EditorView({
        doc: initial,
        parent: host.current!,
        extensions: [
          basicSetup,
          markdown(),
          theme,
          EditorView.lineWrapping,
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current(u.state.doc.toString());
          }),
          EditorView.domEventHandlers({
            paste(event, editorView) {
              const upload = onImageUploadRef.current;
              const file = Array.from(event.clipboardData?.items ?? [])
                .find((item) => item.type.startsWith("image/"))
                ?.getAsFile();
              if (!upload || !file) return false;
              event.preventDefault();

              const token = `pasting-image-${++pasteCounter}`;
              const placeholder = `![Uploading…](${token})`;
              const { from, to } = editorView.state.selection.main;
              editorView.dispatch({ changes: { from, to, insert: placeholder }, selection: { anchor: from + placeholder.length } });

              upload(file).then((result) => {
                replacePlaceholder(
                  editorView,
                  placeholder,
                  "filename" in result
                    ? `\n<PostImage src="/media/${result.filename}" alt="" width="720" />\n`
                    : `<!-- image upload failed: ${result.error} -->`,
                );
              });
              return true;
            },
          }),
        ],
      });
      view.current = v;
      return () => v.destroy();
      // The editor owns its document after mount; `initial` is only the seed.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useImperativeHandle(ref, () => ({
      insert(text: string) {
        const v = view.current;
        if (!v) return;
        const { from, to } = v.state.selection.main;
        const selected = v.state.sliceDoc(from, to);
        const insert = text.includes("$SEL") ? text.replace("$SEL", selected || "text") : text;
        v.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length } });
        v.focus();
      },
    }));

    return <div ref={host} style={{ height: "100%", border: "1px solid var(--border-accent)", borderRadius: "6px", overflow: "hidden" }} />;
  },
);

export default MarkdownEditor;
