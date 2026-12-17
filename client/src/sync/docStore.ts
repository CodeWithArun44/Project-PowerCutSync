import * as Y from 'yjs';

export type SyncStatus = 'offline' | 'syncing' | 'synced';

export interface NoteSummary {
  id: string;
  title: string;
  preview: string;
  createdAt: number;
  updatedAt: number;
  deleted: boolean;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  order: number;
  createdAt: number;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getNotesMap(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>('notes');
}

export function getTodosMap(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>('todos');
}

export function createNote(doc: Y.Doc, title = 'Untitled note', initialContent = ''): string {
  const id = generateId();
  const now = Date.now();
  doc.transact(() => {
    const noteMap = new Y.Map<unknown>();
    const content = new Y.Text();
    if (initialContent) {
      content.insert(0, initialContent);
    }
    noteMap.set('id', id);
    noteMap.set('title', title);
    noteMap.set('content', content);
    noteMap.set('createdAt', now);
    noteMap.set('updatedAt', now);
    noteMap.set('deleted', false);
    getNotesMap(doc).set(id, noteMap);
  });
  return id;
}

export function updateNoteTitle(doc: Y.Doc, id: string, title: string): void {
  const noteMap = getNotesMap(doc).get(id);
  if (!noteMap) return;
  doc.transact(() => {
    noteMap.set('title', title);
    noteMap.set('updatedAt', Date.now());
  });
}

export function touchNoteUpdatedAt(doc: Y.Doc, id: string): void {
  const noteMap = getNotesMap(doc).get(id);
  if (!noteMap) return;
  doc.transact(() => {
    noteMap.set('updatedAt', Date.now());
  });
}

/**
 * Tombstone delete: sets `deleted: true` so concurrent Y.Text edits on another
 * device are preserved in the CRDT while the note stays hidden on both devices.
 */
export function deleteNote(doc: Y.Doc, id: string): void {
  const noteMap = getNotesMap(doc).get(id);
  if (!noteMap) return;
  doc.transact(() => {
    noteMap.set('deleted', true);
    noteMap.set('updatedAt', Date.now());
  });
}

export function getNoteContent(doc: Y.Doc, id: string): Y.Text | null {
  const noteMap = getNotesMap(doc).get(id);
  if (!noteMap) return null;
  const content = noteMap.get('content');
  return content instanceof Y.Text ? content : null;
}

export function getActiveNotes(doc: Y.Doc): NoteSummary[] {
  const notesMap = getNotesMap(doc);
  const items: NoteSummary[] = [];

  notesMap.forEach((noteMap, key) => {
    const deleted = noteMap.get('deleted') === true;
    if (deleted) return;

    const id = typeof noteMap.get('id') === 'string' ? (noteMap.get('id') as string) : key;
    const title = typeof noteMap.get('title') === 'string' ? (noteMap.get('title') as string) : 'Untitled note';
    const content = noteMap.get('content');
    const rawText = content instanceof Y.Text ? content.toString() : '';
    const preview = rawText.trim().slice(0, 100);
    const createdAt = typeof noteMap.get('createdAt') === 'number' ? (noteMap.get('createdAt') as number) : 0;
    const updatedAt = typeof noteMap.get('updatedAt') === 'number' ? (noteMap.get('updatedAt') as number) : 0;

    items.push({ id, title, preview, createdAt, updatedAt, deleted });
  });

  return items.sort((a, b) => {
    if (b.updatedAt !== a.updatedAt) return b.updatedAt - a.updatedAt;
    return a.id.localeCompare(b.id);
  });
}

export function getSortedTodos(doc: Y.Doc): TodoItem[] {
  const todosMap = getTodosMap(doc);
  const items: TodoItem[] = [];

  todosMap.forEach((todoMap, key) => {
    const id = typeof todoMap.get('id') === 'string' ? (todoMap.get('id') as string) : key;
    const text = typeof todoMap.get('text') === 'string' ? (todoMap.get('text') as string) : '';
    const completed = todoMap.get('completed') === true;
    const order = typeof todoMap.get('order') === 'number' ? (todoMap.get('order') as number) : 0;
    const createdAt = typeof todoMap.get('createdAt') === 'number' ? (todoMap.get('createdAt') as number) : 0;
    items.push({ id, text, completed, order, createdAt });
  });

  return items.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.id.localeCompare(b.id);
  });
}

export function addTodo(doc: Y.Doc, text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const id = generateId();
  const current = getSortedTodos(doc);
  const last = current[current.length - 1];
  const nextOrder = last ? last.order + 1 : 1;

  doc.transact(() => {
    const todoMap = new Y.Map<unknown>();
    todoMap.set('id', id);
    todoMap.set('text', trimmed);
    todoMap.set('completed', false);
    todoMap.set('order', nextOrder);
    todoMap.set('createdAt', Date.now());
    getTodosMap(doc).set(id, todoMap);
  });
  return id;
}

export function editTodoText(doc: Y.Doc, id: string, text: string): void {
  const trimmed = text.trim();
  const todoMap = getTodosMap(doc).get(id);
  if (!todoMap || !trimmed) return;
  doc.transact(() => {
    todoMap.set('text', trimmed);
  });
}

export function toggleTodo(doc: Y.Doc, id: string): void {
  const todoMap = getTodosMap(doc).get(id);
  if (!todoMap) return;
  const current = todoMap.get('completed') === true;
  doc.transact(() => {
    todoMap.set('completed', !current);
  });
}

export function deleteTodo(doc: Y.Doc, id: string): void {
  getTodosMap(doc).delete(id);
}

export function reorderTodo(doc: Y.Doc, id: string, targetIndex: number): void {
  const sorted = getSortedTodos(doc);
  const currentIndex = sorted.findIndex((item) => item.id === id);
  if (currentIndex === -1 || sorted.length < 2) return;

  const clampedTarget = Math.max(0, Math.min(targetIndex, sorted.length - 1));
  if (clampedTarget === currentIndex) return;

  const withoutMoved = sorted.filter((item) => item.id !== id);
  const prev = clampedTarget > 0 ? withoutMoved[clampedTarget - 1] : undefined;
  const next = withoutMoved[clampedTarget];

  let newOrder: number;
  if (!prev && next) {
    newOrder = next.order - 1;
  } else if (prev && !next) {
    newOrder = prev.order + 1;
  } else if (prev && next) {
    newOrder = (prev.order + next.order) / 2;
  } else {
    newOrder = 1;
  }

  const todoMap = getTodosMap(doc).get(id);
  if (!todoMap) return;
  doc.transact(() => {
    todoMap.set('order', newOrder);
  });
}
