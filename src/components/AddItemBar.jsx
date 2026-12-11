import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { addItem, db, findOrCreateProduct, nameKey } from '../db.js';

// Text field to add an item. Suggests things you've added before.
// New items get the store that's currently filtered, or the stores you bought it at last time.
export default function AddItemBar({ listId, activeStoreId }) {
  const [text, setText] = useState('');
  const query = nameKey(text);

  const suggestions = useLiveQuery(async () => {
    if (query.length < 2) return [];
    const matches = await db.products.filter((product) => product.nameKey.includes(query)).toArray();
    return matches
      .sort((a, b) => {
        const aStarts = a.nameKey.startsWith(query) ? 0 : 1;
        const bStarts = b.nameKey.startsWith(query) ? 0 : 1;
        return aStarts - bStarts || (b.timesBought ?? 0) - (a.timesBought ?? 0);
      })
      .slice(0, 5);
  }, [query]);

  function storesFor(product) {
    if (activeStoreId) return [activeStoreId];
    return product.lastStoreIds ?? [];
  }

  async function addProduct(product) {
    await addItem({ listId, productId: product.id, storeIds: storesFor(product) });
    setText('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const name = text.trim();
    if (!name) return;
    const product = await findOrCreateProduct({ name });
    await addProduct(product);
  }

  return (
    <div className="add-bar">
      <form className="add-bar-form" onSubmit={handleSubmit}>
        <input
          className="input add-bar-input"
          placeholder="Add an item"
          value={text}
          onChange={(event) => setText(event.target.value)}
          enterKeyHint="done"
          autoComplete="off"
          maxLength={80}
          aria-label="Add an item"
        />
        <button type="submit" className="btn btn--primary btn--square" disabled={!text.trim()} aria-label="Add">
          <Plus size={22} />
        </button>
      </form>
      {suggestions?.length > 0 && (
        <ul className="suggestions">
          {suggestions.map((product) => (
            <li key={product.id}>
              <button type="button" className="suggestion" onClick={() => addProduct(product)}>
                {product.image && <img src={product.image} alt="" className="thumb thumb--sm" loading="lazy" />}
                <span>{product.name}</span>
                {product.brand && <span className="muted small">{product.brand}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
