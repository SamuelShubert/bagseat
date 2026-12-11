import { formatPrice } from '../lib/format.js';
import { priceAt } from '../lib/useListRows.js';
import StoreBadge from './StoreBadge.jsx';

// Estimated cost of the open items, per store. Only items tagged with that store count.
export default function Totals({ rows, stores, activeStoreId }) {
  const shown = activeStoreId ? stores.filter((store) => store.id === activeStoreId) : stores;

  const totals = shown
    .map((store) => {
      const tagged = rows.filter((row) => row.storeIds.includes(store.id));
      let sum = 0;
      let missing = 0;
      for (const row of tagged) {
        const price = priceAt(row, store.id);
        if (price === null) missing++;
        else sum += price * row.qty;
      }
      return { store, count: tagged.length, sum, missing };
    })
    .filter((total) => total.count > 0);

  if (totals.length === 0) return null;

  return (
    <section className="totals card" aria-label="Estimated cost">
      <h2 className="totals-title">Estimated cost</h2>
      <ul>
        {totals.map(({ store, count, sum, missing }) => (
          <li key={store.id} className="totals-row">
            <StoreBadge store={store} size="sm" />
            <span className="totals-name">
              {store.name}
              <span className="muted small">
                {count} {count === 1 ? 'item' : 'items'}
                {missing > 0 && `, ${missing} without price`}
              </span>
            </span>
            <span className="totals-sum">{missing === count ? '-' : formatPrice(sum)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
