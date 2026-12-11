import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { addItem, db, nameKey } from '../db.js';
import Sheet from './Sheet.jsx';
import StoreBadge from './StoreBadge.jsx';

// Things you've checked off before, most recent first. One tap puts them back on the list.
export default function BuyAgainSheet({ listId, openRows, stores, activeStoreId, onClose }) {
  const [search, setSearch] = useState('');
  const [added, setAdded] = useState([]);
  const storeById = new Map(stores.map((store) => [store.id, store]));
  const onList = new Set(openRows.map((row) => row.productId));

  const products = useLiveQuery(
    () => db.products.orderBy('lastBoughtAt').reverse().toArray(),
    [],
  );

  const query = nameKey(search);
  const shown = (products ?? []).filter(
    (product) => (!query || product.nameKey.includes(query)) && (!onList.has(product.id) || added.includes(product.id)),
  );

  async function handleAdd(product) {
    const storeIds = activeStoreId ? [activeStoreId] : (product.lastStoreIds ?? []);
    await addItem({ listId, productId: product.id, storeIds });
    setAdded((current) => [...current, product.id]);
  }

  return (
    <Sheet title="Buy again" onClose={onClose}>
      <input
        className="input"
        placeholder="Search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search past items"
      />
      {products && shown.length === 0 && (
        <p className="empty">
          {products.length === 0
            ? 'Items you check off show up here, so you can add them again with one tap.'
            : 'Nothing found.'}
        </p>
      )}
      <ul className="again-list">
        {shown.map((product) => {
          const isAdded = added.includes(product.id);
          return (
            <li key={product.id} className="again-row">
              {product.image && <img src={product.image} alt="" className="thumb" loading="lazy" />}
              <span className="again-text">
                <span>{product.name}</span>
                <span className="muted small">
                  Bought {product.timesBought}x
                  {product.lastStoreIds?.length > 0 && ' at '}
                </span>
                <span className="item-stores">
                  {product.lastStoreIds?.map((id) => (
                    <StoreBadge key={id} store={storeById.get(id)} size="xs" />
                  ))}
                </span>
              </span>
              <button
                type="button"
                className={`btn btn--small ${isAdded ? 'btn--ghost' : 'btn--primary'}`}
                onClick={() => handleAdd(product)}
              >
                <Plus size={16} /> {isAdded ? 'Again' : 'Add'}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
