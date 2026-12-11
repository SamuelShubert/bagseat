import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { deleteItem, saveOffer, updateItem, updateProduct } from '../db.js';
import { formatPrice, isHttpUrl, parsePrice } from '../lib/format.js';
import Sheet from './Sheet.jsx';
import StoreBadge from './StoreBadge.jsx';
import StoreToggles from './StoreToggles.jsx';

// Edit an item: name, quantity, note, stores, and per store the price and product link.
// Prices and links belong to the product, so they're remembered for next time.
export default function ItemSheet({ row, stores, onClose }) {
  const { product } = row;
  const [name, setName] = useState(product.name);
  const [qty, setQty] = useState(row.qty);
  const [note, setNote] = useState(row.note ?? '');
  const [storeIds, setStoreIds] = useState(row.storeIds);
  const [offers, setOffers] = useState(() => {
    const map = {};
    for (const store of stores) {
      const offer = row.offers.find((o) => o.storeId === store.id);
      map[store.id] = {
        price: typeof offer?.price === 'number' ? String(offer.price).replace('.', ',') : '',
        url: offer?.url ?? '',
      };
    }
    return map;
  });
  const [error, setError] = useState(null);

  const tagged = stores.filter((store) => storeIds.includes(store.id));

  function setOffer(storeId, field, value) {
    setOffers((current) => ({ ...current, [storeId]: { ...current[storeId], [field]: value } }));
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('The item needs a name.');
      return;
    }
    for (const store of tagged) {
      const { price, url } = offers[store.id];
      if (Number.isNaN(parsePrice(price))) {
        setError(`The price at ${store.name} isn't a number.`);
        return;
      }
      if (url.trim() && !isHttpUrl(url.trim())) {
        setError(`The link for ${store.name} should start with https://`);
        return;
      }
    }

    if (name.trim() !== product.name) await updateProduct(product.id, { name });
    await updateItem(row.id, { qty, note: note.trim(), storeIds });
    for (const store of tagged) {
      const { price, url } = offers[store.id];
      await saveOffer(product.id, store.id, { price: parsePrice(price), url });
    }
    onClose();
  }

  async function handleDelete() {
    await deleteItem(row.id);
    onClose();
  }

  return (
    <Sheet
      title="Item"
      onClose={onClose}
      footer={
        <div className="button-row">
          <button type="button" className="btn btn--danger" onClick={handleDelete}>
            <Trash2 size={18} /> Remove
          </button>
          <button type="submit" form="item-form" className="btn btn--primary">
            Save
          </button>
        </div>
      }
    >
      <form id="item-form" className="item-form" onSubmit={handleSave}>
        {(product.image || product.barcode) && (
          <div className="scan-product">
            {product.image && <img src={product.image} alt="" className="thumb thumb--lg" />}
            <div>
              {product.brand && <p className="small">{product.brand}</p>}
              {product.quantity && <p className="muted small">{product.quantity}</p>}
              {product.barcode && <p className="muted small">Barcode {product.barcode}</p>}
            </div>
          </div>
        )}

        <label className="field">
          <span className="field-label">Name</span>
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} />
        </label>

        <div className="field-row">
          <div className="field">
            <span className="field-label">Quantity</span>
            <div className="stepper">
              <button type="button" className="icon-btn" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">
                -
              </button>
              <span className="stepper-value">{qty}</span>
              <button type="button" className="icon-btn" onClick={() => setQty(qty + 1)} aria-label="More">
                +
              </button>
            </div>
          </div>
          <label className="field field--grow">
            <span className="field-label">Note</span>
            <input
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. the green one"
              maxLength={80}
            />
          </label>
        </div>

        <div className="field">
          <span className="field-label">Buy at</span>
          <StoreToggles stores={stores} value={storeIds} onChange={setStoreIds} />
        </div>

        {tagged.length > 0 && (
          <div className="field">
            <span className="field-label">Price and link per store</span>
            <ul className="offer-list">
              {tagged.map((store) => {
                const offer = offers[store.id];
                const parsed = parsePrice(offer.price);
                return (
                  <li key={store.id} className="offer card">
                    <div className="offer-head">
                      <StoreBadge store={store} size="sm" />
                      <span>{store.name}</span>
                      {typeof parsed === 'number' && !Number.isNaN(parsed) && qty > 1 && (
                        <span className="muted small offer-total">{qty}x = {formatPrice(parsed * qty)}</span>
                      )}
                    </div>
                    <div className="offer-fields">
                      <label className="price-input">
                        <span aria-hidden="true">€</span>
                        <input
                          className="input"
                          inputMode="decimal"
                          placeholder="0,00"
                          value={offer.price}
                          onChange={(event) => setOffer(store.id, 'price', event.target.value)}
                          aria-label={`Price at ${store.name}`}
                        />
                      </label>
                      <input
                        className="input offer-url"
                        type="url"
                        inputMode="url"
                        placeholder="Product link (optional)"
                        value={offer.url}
                        onChange={(event) => setOffer(store.id, 'url', event.target.value)}
                        aria-label={`Product link at ${store.name}`}
                      />
                      {isHttpUrl(offer.url.trim()) && (
                        <a
                          className="icon-btn"
                          href={offer.url.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open product page at ${store.name}`}
                        >
                          <ExternalLink size={18} />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {error && <p className="form-error">{error}</p>}
      </form>
    </Sheet>
  );
}
