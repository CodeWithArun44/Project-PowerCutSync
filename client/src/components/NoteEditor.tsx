import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import * as Y from 'yjs';
import { yCollab } from 'y-codemirror.next';

interface NoteEditorProps {
  noteId: string;
  title: string;
  yText: Y.Text;
  darkMode: boolean;
  onTitleChange: (title: string) => void;
  onDelete: () => void;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  noteId,
  title,
  yText,
  darkMode,
  onTitleChange,
  onDelete,
}) => {
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    const container = editorContainerRef.current;
    if (!container) return;

    const undoManager = new Y.UndoManager(yText);
    const extensions = [
      keymap.of([...defaultKeymap, ...historyKeymap]),
      history(),
      markdown(),
      placeholder('Write your note here... (works offline)'),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': 'Note body editor' }),
      yCollab(yText, null, { undoManager }),
    ];

    if (darkMode) {
      extensions.push(oneDark);
    }

    const state = EditorState.create({
      doc: yText.toString(),
      extensions,
    });

    const view = new EditorView({
      state,
      parent: container,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
      undoManager.destroy();
    };
  }, [noteId, yText, darkMode]);

  return (
    <section className="note-editor-pane" aria-label="Note editor">
      <div className="note-editor-toolbar">
        <input
          type="text"
          className="note-title-input"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Note title..."
          aria-label="Note title"
          data-testid="note-title-input"
        />
        <button
          type="button"
          className="btn btn-danger"
          onClick={onDelete}
          aria-label="Delete note"
          data-testid="delete-note-btn"
        >
          Delete
        </button>
      </div>
      <div
        ref={editorContainerRef}
        className="codemirror-host"
        data-testid="note-codemirror"
      />
    </section>
  );
};
