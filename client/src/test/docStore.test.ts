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

function syncDocs(docA: Y.Doc, docB: Y.Doc): void {
  const stateA = Y.encodeStateAsUpdate(docA);
  const stateB = Y.encodeStateAsUpdate(docB);
  Y.applyUpdate(docA, stateB);
  Y.applyUpdate(docB, stateA);
}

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

describe('docStore offline CRDT merge', () => {
  it('merges concurrent offline edits to the same note without losing either edit', () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();

    const noteId = createNote(docA, 'Shared Note', 'Line 1\n');
    syncDocs(docA, docB);

    // Both devices go offline and edit the same Y.Text concurrently
    const textA = getNoteContent(docA, noteId)!;
    const textB = getNoteContent(docB, noteId)!;
    textA.insert(textA.length, 'Edit from A\n');
    textB.insert(textB.length, 'Edit from B\n');

    syncDocs(docA, docB);

    const mergedA = getNoteContent(docA, noteId)!.toString();
    const mergedB = getNoteContent(docB, noteId)!.toString();
    expect(mergedA).toBe(mergedB);
    expect(mergedA).toContain('Line 1');
    expect(mergedA).toContain('Edit from A');
    expect(mergedA).toContain('Edit from B');
  });

  it('converges concurrent to-do add, complete, and reorder across offline clients', () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();

    const t1 = addTodo(docA, 'Buy milk');
    const t2 = addTodo(docA, 'Write tests');
    syncDocs(docA, docB);

    // Offline on A: complete t1, reorder t2 to top, add t3
    toggleTodo(docA, t1);
    reorderTodo(docA, t2, 0);
    addTodo(docA, 'From A');

    // Offline on B: complete t2, add t4
    toggleTodo(docB, t2);
    addTodo(docB, 'From B');

    syncDocs(docA, docB);

    const todosA = getSortedTodos(docA);
    const todosB = getSortedTodos(docB);
    expect(todosA).toEqual(todosB);
    expect(todosA.map((t) => t.text)).toContain('From A');
    expect(todosA.map((t) => t.text)).toContain('From B');
    expect(todosA.find((t) => t.id === t1)?.completed).toBe(true);
    expect(todosA.find((t) => t.id === t2)?.completed).toBe(true);
    // t2 was reordered before t1 and its completion survived
    const idx1 = todosA.findIndex((t) => t.id === t1);
    const idx2 = todosA.findIndex((t) => t.id === t2);
    expect(idx2).toBeLessThan(idx1);
  });

  it('hides deleted note (tombstone wins) while preserving concurrent text edits in CRDT', () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();

    const noteId = createNote(docA, 'Draft', 'Initial');
    syncDocs(docA, docB);

    // Device A deletes while Device B edits offline
    deleteNote(docA, noteId);
    const textB = getNoteContent(docB, noteId)!;
    textB.insert(textB.length, ' + offline edit');

    syncDocs(docA, docB);

    expect(getActiveNotes(docA)).toHaveLength(0);
    expect(getActiveNotes(docB)).toHaveLength(0);
    expect(getNoteContent(docA, noteId)?.toString()).toBe('Initial + offline edit');
  });
});
