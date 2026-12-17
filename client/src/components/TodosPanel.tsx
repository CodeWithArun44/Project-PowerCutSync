import React, { useState } from 'react';
import type { TodoItem } from '../sync/docStore';

interface TodosPanelProps {
  todos: TodoItem[];
  onAddTodo: (text: string) => void;
  onEditTodo: (id: string, text: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onReorderTodo: (id: string, targetIndex: number) => void;
}

export const TodosPanel: React.FC<TodosPanelProps> = ({
  todos,
  onAddTodo,
  onEditTodo,
  onToggleTodo,
  onDeleteTodo,
  onReorderTodo,
}) => {
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddTodo(newText);
    setNewText('');
  };

  const startEdit = (todo: TodoItem) => {
    setEditingId(todo.id);
    setEditingText(todo.text);
  };

  const commitEdit = (id: string) => {
    if (editingText.trim()) {
      onEditTodo(id, editingText);
    }
    setEditingId(null);
    setEditingText('');
  };

  return (
    <aside className="panel todos-panel" aria-label="To-do list">
      <div className="panel-header">
        <h2>To-Dos</h2>
        <span className="count-pill" aria-label={`${todos.length} items`}>
          {todos.filter((t) => !t.completed).length} left
        </span>
      </div>

      <form className="todo-add-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a to-do..."
          aria-label="New to-do text"
          data-testid="new-todo-input"
        />
        <button type="submit" className="btn btn-primary" data-testid="add-todo-btn">
          Add
        </button>
      </form>

      <ul className="todos-list" data-testid="todos-list">
        {todos.length === 0 ? (
          <li className="empty-state">No to-dos yet.</li>
        ) : (
          todos.map((todo, index) => (
            <li
              key={todo.id}
              className={`todo-item ${todo.completed ? 'completed' : ''}`}
              draggable
              onDragStart={() => setDraggedId(todo.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedId && draggedId !== todo.id) {
                  onReorderTodo(draggedId, index);
                }
                setDraggedId(null);
              }}
              onDragEnd={() => setDraggedId(null)}
              data-testid={`todo-item-${todo.id}`}
            >
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => onToggleTodo(todo.id)}
                aria-label={`Mark "${todo.text}" as ${todo.completed ? 'incomplete' : 'complete'}`}
                data-testid={`todo-checkbox-${todo.id}`}
              />

              {editingId === todo.id ? (
                <input
                  type="text"
                  className="todo-edit-input"
                  value={editingText}
                  autoFocus
                  onChange={(e) => setEditingText(e.target.value)}
                  onBlur={() => commitEdit(todo.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEdit(todo.id);
                    if (e.key === 'Escape') {
                      setEditingId(null);
                      setEditingText('');
                    }
                  }}
                  aria-label="Edit to-do text"
                />
              ) : (
                <span
                  className="todo-text"
                  onDoubleClick={() => startEdit(todo)}
                  title="Double-click to edit"
                >
                  {todo.text}
                </span>
              )}

              <div className="todo-actions">
                <button
                  type="button"
                  className="btn-mini"
                  disabled={index === 0}
                  onClick={() => onReorderTodo(todo.id, index - 1)}
                  aria-label={`Move "${todo.text}" up`}
                  title="Move up"
                  data-testid={`todo-up-${todo.id}`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  disabled={index === todos.length - 1}
                  onClick={() => onReorderTodo(todo.id, index + 1)}
                  aria-label={`Move "${todo.text}" down`}
                  title="Move down"
                  data-testid={`todo-down-${todo.id}`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => startEdit(todo)}
                  aria-label={`Edit "${todo.text}"`}
                  title="Edit"
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="btn-mini btn-mini-danger"
                  onClick={() => onDeleteTodo(todo.id)}
                  aria-label={`Delete "${todo.text}"`}
                  title="Delete"
                  data-testid={`todo-delete-${todo.id}`}
                >
                  ✕
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </aside>
  );
};
