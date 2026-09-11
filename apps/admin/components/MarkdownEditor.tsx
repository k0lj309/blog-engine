"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { markdown } from "@codemirror/lang-markdown";

export type MarkdownEditorHandle = {
  /** Replaces the selection with `text`, or wraps it when `text` contains `$SEL`. */
  insert: (text: string) => void;
};

const theme = EditorView.theme({
  "&": { fontSize: "0.85rem", height: "100%", background: "var(--bg)", color: "var(--text)" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), monospace", lineHeight: "1.6" },
  ".cm-content": { caretColor: "var(--orange)" },
  ".cm-gutters": { background: "var(--bg-card)", color: "var(--text-muted)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { background: "var(--bg-hover)" },
  "&.cm-focused": { outline: "none" },
});

const MarkdownEditor = forwardRef<MarkdownEditorHandle, { initial: string; onChange: (value: string) => void }>(
  function MarkdownEditor({ initial, onChange }, ref) {
    const host = useRef<HTMLDivElement>(null);
    const view = useRef<EditorView | null>(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
      onChangeRef.current = onChange;
    }, [onChange]);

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
