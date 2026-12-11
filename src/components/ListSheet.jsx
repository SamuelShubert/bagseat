import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { addList, db, deleteList, renameList } from '../db.js';
import Sheet from './Sheet.jsx';

// Switch between lists, make new ones, rename or delete them.
export default function ListSheet({ lists, activeId, onSelect, onClose }) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  // Open (not checked) items per list.
  const counts = useLiveQuery(async () => {
    const items = await db.items.toArray();
    const map = {};
    for (const item of items) {
      if (!item.checked) map[item.listId] = (map[item.listId] ?? 0) + 1;
    }
    return map;
  }, []);

  async function handleAdd(event) {
    event.preventDefault();
    if (!newName.trim()) return;
    const id = await addList(newName);
    setNewName('');
    onSelect(id);
  }

  function startEdit(list) {
    setEditingId(list.id);
    setEditName(list.name);
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (editName.trim()) await renameList(editingId, editName);
    setEditingId(null);
  }

  async function handleDelete(list) {
    if (lists.length <= 1) return;
    if (!window.confirm(`Delete "${list.name}" and everything on it?`)) return;
    await deleteList(list.id);
    if (list.id === activeId) {
      const next = lists.find((l) => l.id !== list.id);
      onSelect(next.id);
    }
  }

  return (
    <Sheet title="Your lists" onClose={onClose}>
      <ul className="list-rows">
        {lists.map((list) => (
          <li key={list.id} className={`list-row${list.id === activeId ? ' is-active' : ''}`}>
            {editingId === list.id ? (
              <form className="list-row-edit" onSubmit={saveEdit}>
                <input
                  className="input"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  maxLength={40}
                  autoFocus
                  aria-label="List name"
                />
                <button type="submit" className="icon-btn" aria-label="Save name">
                  <Check size={20} />
                </button>
              </form>
            ) : (
              <>
                <button type="button" className="list-row-main" onClick={() => onSelect(list.id)}>
                  <span>{list.name}</span>
                  <span className="muted small">{counts?.[list.id] ?? 0} to buy</span>
                </button>
                <button type="button" className="icon-btn" onClick={() => startEdit(list)} aria-label={`Rename ${list.name}`}>
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => handleDelete(list)}
                  disabled={lists.length <= 1}
                  aria-label={`Delete ${list.name}`}
                >
                  <Trash2 size={18} />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form className="inline-form" onSubmit={handleAdd}>
        <input
          className="input"
          placeholder="New list, e.g. Party"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          maxLength={40}
          aria-label="New list name"
        />
        <button type="submit" className="btn btn--primary" disabled={!newName.trim()}>
          <Plus size={18} /> Add
        </button>
      </form>
    </Sheet>
  );
}
