import { useRef, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { addStores, deleteStore, updateStore } from '../db.js';
import { CUSTOM_COLORS, lettersFor } from '../data/chains.js';
import { exportBackup, importBackup, resetEverything } from '../lib/backup.js';
import Sheet from './Sheet.jsx';
import StoreBadge from './StoreBadge.jsx';
import StorePicker from './StorePicker.jsx';

// Manage stores, backups, and credits.
export default function SettingsSheet({ stores, onClose }) {
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState([]);
  const [message, setMessage] = useState(null);
  const fileRef = useRef(null);

  async function saveNewStores() {
    if (picked.length) await addStores(picked);
    setPicked([]);
    setAdding(false);
  }

  function rename(store, name) {
    const clean = name.trim();
    if (!clean || clean === store.name) return;
    // Custom stores get new letters with a new name; chains keep theirs.
    updateStore(store.id, { name: clean, ...(store.chainKey ? {} : { letter: lettersFor(clean) }) });
  }

  function cycleColor(store) {
    const index = CUSTOM_COLORS.indexOf(store.color);
    updateStore(store.id, { color: CUSTOM_COLORS[(index + 1) % CUSTOM_COLORS.length] });
  }

  async function remove(store) {
    if (!window.confirm(`Remove ${store.name}? Items stay on your lists, but lose this store and its prices.`)) return;
    await deleteStore(store.id);
  }

  async function handleExport() {
    setMessage(null);
    try {
      await exportBackup();
    } catch (error) {
      setMessage(`Export failed: ${error.message}`);
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!window.confirm('Importing replaces everything in the app with the backup. Continue?')) return;
    try {
      await importBackup(file);
      setMessage('Backup imported.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleReset() {
    if (!window.confirm('Delete all lists, stores, items and prices? This cannot be undone. Export a backup first if unsure.')) return;
    await resetEverything();
    onClose();
  }

  return (
    <Sheet title="Settings" onClose={onClose}>
      <section className="settings-section">
        <h3>Your stores</h3>
        {adding ? (
          <>
            <StorePicker
              selected={picked}
              onChange={setPicked}
              hideChainKeys={stores.map((store) => store.chainKey).filter(Boolean)}
            />
            <div className="button-row">
              <button type="button" className="btn btn--ghost" onClick={() => { setAdding(false); setPicked([]); }}>
                Cancel
              </button>
              <button type="button" className="btn btn--primary" onClick={saveNewStores} disabled={!picked.length}>
                Add {picked.length || ''}
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className="store-rows">
              {stores.map((store) => (
                <li key={store.id} className="store-row">
                  <button
                    type="button"
                    className="store-row-badge"
                    onClick={() => cycleColor(store)}
                    aria-label={`Change colour of ${store.name}`}
                    title="Tap to change colour"
                  >
                    <StoreBadge store={store} />
                  </button>
                  <input
                    className="input input--plain"
                    defaultValue={store.name}
                    onBlur={(event) => rename(store, event.target.value)}
                    maxLength={40}
                    aria-label={`Name of ${store.name}`}
                  />
                  <button type="button" className="icon-btn" onClick={() => remove(store)} aria-label={`Remove ${store.name}`}>
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => setAdding(true)}>
              <Plus size={18} /> Add stores
            </button>
          </>
        )}
      </section>

      <section className="settings-section">
        <h3>Backup</h3>
        <p className="muted small">
          Everything is saved only on this phone. Export a backup now and then (e.g. to Files or iCloud Drive), so you
          don't lose your lists if the app or its data is removed.
        </p>
        <div className="button-row">
          <button type="button" className="btn btn--ghost" onClick={handleExport}>
            <Download size={18} /> Export
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={18} /> Import
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleImport} />
        </div>
        {message && <p className="notice">{message}</p>}
      </section>

      <section className="settings-section">
        <h3>Credits</h3>
        <p className="muted small">
          Product names and photos from{' '}
          <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">
            Open Food Facts
          </a>{' '}
          (ODbL). Icons by{' '}
          <a href="https://lucide.dev" target="_blank" rel="noopener noreferrer">
            Lucide
          </a>{' '}
          (ISC). Store colours are only for recognition; Bagseat isn't connected to any supermarket.
        </p>
      </section>

      <section className="settings-section">
        <button type="button" className="btn btn--danger btn--block" onClick={handleReset}>
          <Trash2 size={18} /> Delete all data
        </button>
      </section>
    </Sheet>
  );
}
