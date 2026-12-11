import StoreBadge from './StoreBadge.jsx';

// Horizontal row of chips: All, each store, and "No store" when some items have none.
// Counts only items that aren't checked off yet.
export default function StoreFilter({ stores, rows, filter, onChange }) {
  const unassigned = rows.filter((row) => row.storeIds.length === 0).length;

  return (
    <nav className="filter-bar" aria-label="Filter by store">
      <button
        type="button"
        className={`filter-chip${filter === 'all' ? ' is-on' : ''}`}
        aria-pressed={filter === 'all'}
        onClick={() => onChange('all')}
      >
        All <span className="filter-count">{rows.length}</span>
      </button>
      {stores.map((store) => {
        const count = rows.filter((row) => row.storeIds.includes(store.id)).length;
        const on = filter === store.id;
        return (
          <button
            key={store.id}
            type="button"
            className={`filter-chip${on ? ' is-on' : ''}`}
            aria-pressed={on}
            onClick={() => onChange(store.id)}
          >
            <StoreBadge store={store} size="sm" />
            {store.name}
            {count > 0 && <span className="filter-count">{count}</span>}
          </button>
        );
      })}
      {(unassigned > 0 || filter === 'none') && (
        <button
          type="button"
          className={`filter-chip${filter === 'none' ? ' is-on' : ''}`}
          aria-pressed={filter === 'none'}
          onClick={() => onChange('none')}
        >
          No store <span className="filter-count">{unassigned}</span>
        </button>
      )}
    </nav>
  );
}
