import React from 'react';
import type { NoteSummary } from '../sync/docStore';

interface NotesPanelProps {
  notes: NoteSummary[];
  selectedNoteId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  selectedNoteId,
  searchQuery,
  onSearchChange,
  onSelectNote,
  onCreateNote,
}) => {
  const query = searchQuery.trim().toLowerCase();
  const filtered = query
    ? notes.filter(
        (note) =>
          note.title.toLowerCase().includes(query) ||
          note.preview.toLowerCase().includes(query),
      )
    : notes;

  return (
    <aside className="panel notes-sidebar" aria-label="Notes list">
      <div className="panel-header">
        <h2>Notes</h2>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onCreateNote}
          data-testid="new-note-btn"
        >
          + New Note
        </button>
      </div>

      <div className="search-box">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search notes..."
          aria-label="Search notes"
          data-testid="search-notes-input"
        />
      </div>

      <ul className="notes-list" role="listbox" aria-label="Notes">
        {filtered.length === 0 ? (
          <li className="empty-state">
            {query ? 'No matching notes.' : 'No notes yet. Create one!'}
          </li>
        ) : (
          filtered.map((note) => {
            const isSelected = note.id === selectedNoteId;
            return (
              <li key={note.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`note-list-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectNote(note.id)}
                  data-testid={`note-item-${note.id}`}
                >
                  <span className="note-item-title">
                    {note.title.trim() || 'Untitled note'}
                  </span>
                  <span className="note-item-preview">
                    {note.preview || 'Empty note'}
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
};
