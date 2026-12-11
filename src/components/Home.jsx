import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDown, History, ScanBarcode, Settings, Trash2 } from 'lucide-react';
import { clearChecked, db, getSetting, setChecked, setSetting } from '../db.js';
import { useListRows } from '../lib/useListRows.js';
import StoreFilter from './StoreFilter.jsx';
import AddItemBar from './AddItemBar.jsx';
import ItemRow from './ItemRow.jsx';
import Totals from './Totals.jsx';
import ListSheet from './ListSheet.jsx';
import ItemSheet from './ItemSheet.jsx';
import BuyAgainSheet from './BuyAgainSheet.jsx';
import ScanSheet from './ScanSheet.jsx';
import SettingsSheet from './SettingsSheet.jsx';

// filter: 'all' | 'none' (items without a store) | a store id
function matchesFilter(row, filter) {
  if (filter === 'all') return true;
  if (filter === 'none') return row.storeIds.length === 0;
  return row.storeIds.includes(filter);
}

export default function Home() {
  const lists = useLiveQuery(() => db.lists.orderBy('createdAt').toArray(), []);
  const stores = useLiveQuery(() => db.stores.orderBy('order').toArray(), []);
  const savedListId = useLiveQuery(() => getSetting('activeListId'), [], 'loading');
  const savedFilter = useLiveQuery(() => getSetting('filter'), [], 'loading');

  // Which sheet is open: null | 'lists' | 'scan' | 'again' | 'settings' | { item: id }
  const [sheet, setSheet] = useState(null);

  const list = lists?.find((l) => l.id === savedListId) ?? lists?.[0] ?? null;
  const rows = useListRows(list?.id);

  // The saved filter can point at a store that was deleted since.
  const filter = useMemo(() => {
    if (savedFilter === 'loading' || savedFilter === null) return 'all';
    if (savedFilter === 'all' || savedFilter === 'none') return savedFilter;
    return stores?.some((s) => s.id === savedFilter) ? savedFilter : 'all';
  }, [savedFilter, stores]);

  // If all lists are gone (e.g. after importing an empty backup), make a fresh one.
  useEffect(() => {
    if (lists && lists.length === 0) {
      db.lists.add({ name: 'Groceries', createdAt: Date.now() });
    }
  }, [lists]);

  if (!lists || !stores || !rows || savedListId === 'loading' || savedFilter === 'loading' || !list) return null;

  const storeById = new Map(stores.map((store) => [store.id, store]));
  const open = rows.filter((row) => !row.checked).sort((a, b) => a.createdAt - b.createdAt);
  const done = rows.filter((row) => row.checked).sort((a, b) => (b.checkedAt ?? 0) - (a.checkedAt ?? 0));
  const visibleOpen = open.filter((row) => matchesFilter(row, filter));
  const visibleDone = done.filter((row) => matchesFilter(row, filter));
  const activeStoreId = typeof filter === 'number' ? filter : null;
  const editingRow = sheet?.item ? rows.find((row) => row.id === sheet.item) : null;

  function selectList(id) {
    setSetting('activeListId', id);
    setSheet(null);
  }

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="list-switch" onClick={() => setSheet('lists')}>
          <span className="list-switch-name">{list.name}</span>
          <ChevronDown size={20} />
        </button>
        <div className="topbar-actions">
          <button type="button" className="icon-btn" onClick={() => setSheet('again')} aria-label="Buy again">
            <History size={22} />
          </button>
          <button type="button" className="icon-btn" onClick={() => setSheet('settings')} aria-label="Settings">
            <Settings size={22} />
          </button>
        </div>
      </header>

      {stores.length > 0 && (
        <StoreFilter stores={stores} rows={open} filter={filter} onChange={(value) => setSetting('filter', value)} />
      )}

      <main className="content">
        <AddItemBar listId={list.id} activeStoreId={activeStoreId} />

        {visibleOpen.length === 0 && (
          <p className="empty">
            {open.length === 0
              ? 'Your list is empty. Type an item above or scan a barcode.'
              : 'Nothing on your list for this store.'}
          </p>
        )}

        <ul className="item-list">
          {visibleOpen.map((row) => (
            <ItemRow
              key={row.id}
              row={row}
              storeById={storeById}
              activeStoreId={activeStoreId}
              onToggle={() => setChecked(row, true)}
              onOpen={() => setSheet({ item: row.id })}
            />
          ))}
        </ul>

        {visibleOpen.length > 0 && <Totals rows={visibleOpen} stores={stores} activeStoreId={activeStoreId} />}

        {visibleDone.length > 0 && (
          <section className="done">
            <div className="done-head">
              <h2>In your bag ({visibleDone.length})</h2>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => clearChecked(list.id)}>
                <Trash2 size={16} /> Clear
              </button>
            </div>
            <ul className="item-list item-list--done">
              {visibleDone.map((row) => (
                <ItemRow
                  key={row.id}
                  row={row}
                  storeById={storeById}
                  activeStoreId={activeStoreId}
                  onToggle={() => setChecked(row, false)}
                  onOpen={() => setSheet({ item: row.id })}
                />
              ))}
            </ul>
          </section>
        )}
      </main>

      <button type="button" className="fab" onClick={() => setSheet('scan')} aria-label="Scan a barcode">
        <ScanBarcode size={26} />
        <span>Scan</span>
      </button>

      {sheet === 'lists' && (
        <ListSheet lists={lists} activeId={list.id} onSelect={selectList} onClose={() => setSheet(null)} />
      )}
      {sheet === 'again' && (
        <BuyAgainSheet listId={list.id} openRows={open} stores={stores} activeStoreId={activeStoreId} onClose={() => setSheet(null)} />
      )}
      {sheet === 'scan' && (
        <ScanSheet listId={list.id} stores={stores} activeStoreId={activeStoreId} onClose={() => setSheet(null)} />
      )}
      {sheet === 'settings' && <SettingsSheet stores={stores} onClose={() => setSheet(null)} />}
      {editingRow && <ItemSheet row={editingRow} stores={stores} onClose={() => setSheet(null)} />}
    </div>
  );
}
