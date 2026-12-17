import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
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
} from '../sync/docStore';

describe('docStore local CRDT operations', () => {
  it('creates, updates, and tombstone-deletes notes', () => {
    const doc = new Y.Doc();
    const id = createNote(doc, 'Shopping', 'Milk');
    expect(getActiveNotes(doc)).toHaveLength(1);
    expect(getNoteContent(doc, id)?.toString()).toBe('Milk');

    updateNoteTitle(doc, id, 'Groceries');
    expect(getActiveNotes(doc)[0]?.title).toBe('Groceries');

    deleteNote(doc, id);
    expect(getActiveNotes(doc)).toHaveLength(0);
  });

  it('adds, edits, toggles, reorders, and deletes todos', () => {
    const doc = new Y.Doc();
    const a = addTodo(doc, 'First');
    const b = addTodo(doc, 'Second');
    const c = addTodo(doc, 'Third');

    expect(getSortedTodos(doc).map((t) => t.text)).toEqual(['First', 'Second', 'Third']);

    reorderTodo(doc, c, 0);
    expect(getSortedTodos(doc).map((t) => t.text)).toEqual(['Third', 'First', 'Second']);

    toggleTodo(doc, b);
    editTodoText(doc, a, 'First updated');
    const after = getSortedTodos(doc);
    expect(after.find((t) => t.id === b)?.completed).toBe(true);
    expect(after.find((t) => t.id === a)?.text).toBe('First updated');

    deleteTodo(doc, c);
    expect(getSortedTodos(doc)).toHaveLength(2);
  });
});
