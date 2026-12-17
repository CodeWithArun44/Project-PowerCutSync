import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { HocuspocusProvider, WebSocketStatus } from '@hocuspocus/provider';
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
import { getOrCreateSyncCode, saveSyncCode } from './sync/syncCode';
import { Header } from './components/Header';
import { NotesPanel } from './components/NotesPanel';
import { NoteEditor } from './components/NoteEditor';
import { TodosPanel } from './components/TodosPanel';
import { PairingModal } from './components/PairingModal';

const THEME_STORAGE_KEY = 'powercut-theme';
const SYNC_URL = import.meta.env.VITE_SYNC_URL ?? 'ws://localhost:1234';

export const App: React.FC = () => {
  const [syncCode, setSyncCode] = useState<string>(() => getOrCreateSyncCode());
  const doc = useMemo(() => new Y.Doc(), [syncCode]);
  const [notes, setNotes] = useState<NoteSummary[]>(() => getActiveNotes(doc));
  const [todos, setTodos] = useState<TodoItem[]>(() => getSortedTodos(doc));
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [powerCut, setPowerCut] = useState(false);
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [status, setStatus] = useState<SyncStatus>('offline');
  const [pairingOpen, setPairingOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const providerRef = useRef<HocuspocusProvider | null>(null);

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
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

    const provider = new HocuspocusProvider({
      url: SYNC_URL,
      name: syncCode,
      document: doc,
      token: syncCode,
      onStatus: ({ status: wsStatus }) => {
        if (wsStatus === WebSocketStatus.Disconnected) {
          setStatus('offline');
        } else if (wsStatus === WebSocketStatus.Connecting) {
          setStatus('syncing');
        }
      },
      onSynced: ({ state }) => {
        if (state) {
          setAuthError(null);
          setStatus('synced');
        }
      },
      onAuthenticationFailed: ({ reason }) => {
        setAuthError(reason || 'Sync server rejected the sync code.');
        setStatus('offline');
      },
    });
    providerRef.current = provider;

    refresh();
    doc.on('update', refresh);
    return () => {
      doc.off('update', refresh);
      providerRef.current = null;
      provider.destroy();
      void persistence.destroy();
    };
  }, [doc, syncCode]);

  useEffect(() => {
    const provider = providerRef.current;
    if (!provider) return;

    if (powerCut || !browserOnline) {
      provider.disconnect();
      setStatus('offline');
    } else {
      setStatus('syncing');
      void provider.connect();
    }
  }, [powerCut, browserOnline, syncCode]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) ?? null;
  const selectedYText = selectedNote ? getNoteContent(doc, selectedNote.id) : null;

  const handleCreateNote = () => {
    const id = createNote(doc, 'Untitled note');
    setSelectedNoteId(id);
  };

  const handleApplySyncCode = (nextCode: string) => {
    saveSyncCode(nextCode);
    setAuthError(null);
    setSelectedNoteId(null);
    setSyncCode(nextCode);
  };

  return (
    <div className="app-shell">
      <Header
        status={status}
        powerCut={powerCut}
        darkMode={darkMode}
        onTogglePowerCut={() => setPowerCut((prev) => !prev)}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onOpenPairing={() => setPairingOpen(true)}
      />

      {authError && (
        <div className="auth-banner" role="alert" data-testid="auth-error-banner">
          <span>Sync rejected: {authError}</span>
          <button
            type="button"
            className="btn-mini"
            onClick={() => setPairingOpen(true)}
          >
            Update Sync Code
          </button>
        </div>
      )}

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
              onDelete={() => deleteNote(doc, selectedNote.id)}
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

      <PairingModal
        open={pairingOpen}
        currentCode={syncCode}
        onClose={() => setPairingOpen(false)}
        onApplyCode={handleApplySyncCode}
      />
    </div>
  );
};
