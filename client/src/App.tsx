import React, { useEffect, useMemo, useState } from 'react';
import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import {
  addTodo,
  createNote,
  deleteNote,
  deleteTodo,
  editTodoText,
  getActiveNotes,
  getNoteContent,
  getSortedTodos,
  reorderTodo,
  toggleTodo,
  updateNoteTitle,
  type NoteSummary,
  type SyncStatus,
  type TodoItem,
} from './sync/docStore';
import { getOrCreateSyncCode } from './sync/syncCode';
import { Header } from './components/Header';
import { NotesPanel } from './components/NotesPanel';
import { NoteEditor } from './components/NoteEditor';
import { TodosPanel } from './components/TodosPanel';

const THEME_STORAGE_KEY = 'powercut-theme';

export const App: React.FC = () => {
  const [syncCode] = useState<string>(() => getOrCreateSyncCode());
  const doc = useMemo(() => new Y.Doc(), [syncCode]);
  const [notes, setNotes] = useState<NoteSummary[]>(() => getActiveNotes(doc));
  const [todos, setTodos] = useState<TodoItem[]>(() => getSortedTodos(doc));
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [powerCut, setPowerCut] = useState(false);
  const [status] = useState<SyncStatus>('offline');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const refresh = () => {
      const active = getActiveNotes(doc);
      setNotes(active);
      setTodos(getSortedTodos(doc));
      setSelectedNoteId((prev) => {
        if (prev && active.some((n) => n.id === prev)) return prev;
        return active[0]?.id ?? null;
      });
    };

    const persistence = new IndexeddbPersistence(`powercut-${syncCode}`, doc);
    persistence.on('synced', refresh);

    refresh();
    doc.on('update', refresh);
    return () => {
      doc.off('update', refresh);
      void persistence.destroy();
    };
  }, [doc, syncCode]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? null;
  const selectedYText = selectedNote ? getNoteContent(doc, selectedNote.id) : null;

  const handleCreateNote = () => {
    const id = createNote(doc, 'Untitled note');
    setSelectedNoteId(id);
  };

  const handleDeleteNote = (id: string) => {
    deleteNote(doc, id);
  };

  return (
    <div className="app-shell">
      <Header
        status={status}
        powerCut={powerCut}
        darkMode={darkMode}
        onTogglePowerCut={() => setPowerCut((prev) => !prev)}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenPairing={() => {
          // Pairing modal wired in M3
        }}
      />

      <main className="workspace-grid">
        <NotesPanel
          notes={notes}
          selectedNoteId={selectedNoteId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectNote={setSelectedNoteId}
          onCreateNote={handleCreateNote}
        />

        <section className="panel editor-container" aria-label="Active note">
          {selectedNote && selectedYText ? (
            <NoteEditor
              noteId={selectedNote.id}
              title={selectedNote.title}
              yText={selectedYText}
              darkMode={darkMode}
              onTitleChange={(title) => updateNoteTitle(doc, selectedNote.id, title)}
              onDelete={() => handleDeleteNote(selectedNote.id)}
            />
          ) : (
            <div className="editor-empty">
              <p>Select a note or create a new one to start writing.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCreateNote}
              >
                Create your first note
              </button>
            </div>
          )}
        </section>

        <TodosPanel
          todos={todos}
          onAddTodo={(text) => addTodo(doc, text)}
          onEditTodo={(id, text) => editTodoText(doc, id, text)}
          onToggleTodo={(id) => toggleTodo(doc, id)}
          onDeleteTodo={(id) => deleteTodo(doc, id)}
          onReorderTodo={(id, targetIndex) => reorderTodo(doc, id, targetIndex)}
        />
      </main>
    </div>
  );
};
