import { Check } from 'lucide-react';
import { formatPrice } from '../lib/format.js';
import { priceAt } from '../lib/useListRows.js';
import StoreBadge from './StoreBadge.jsx';

// One item on the list. The circle checks it off; the rest opens the details.
export default function ItemRow({ row, storeById, activeStoreId, onToggle, onOpen }) {
  const { product } = row;

  // Price shown: at the filtered store, or the cheapest known price of the item's stores.
  let priceLabel = null;
  if (activeStoreId) {
    const price = priceAt(row, activeStoreId);
    if (price !== null) priceLabel = formatPrice(price * row.qty);
  } else {
    const prices = row.storeIds.map((id) => priceAt(row, id)).filter((p) => p !== null);
    if (prices.length === 1) priceLabel = formatPrice(prices[0] * row.qty);
    if (prices.length > 1) priceLabel = `from ${formatPrice(Math.min(...prices) * row.qty)}`;
  }

  return (
    <li className={`item${row.checked ? ' is-checked' : ''}`}>
      <button
        type="button"
        className="item-check"
        onClick={onToggle}
        aria-label={row.checked ? `Put ${product.name} back on the list` : `Check off ${product.name}`}
      >
        <span className="item-check-circle">{row.checked && <Check size={16} strokeWidth={3} />}</span>
      </button>

      <button type="button" className="item-body" onClick={onOpen}>
        {product.image && <img src={product.image} alt="" className="thumb" loading="lazy" />}
        <span className="item-text">
          <span className="item-name">
            {row.qty > 1 && <span className="item-qty">{row.qty}x</span>}
            {product.name}
          </span>
          {(row.note || product.brand) && (
            <span className="item-sub">{[product.brand, row.note].filter(Boolean).join(' - ')}</span>
          )}
        </span>
        <span className="item-meta">
          {priceLabel && <span className="item-price">{priceLabel}</span>}
          {!activeStoreId && row.storeIds.length > 0 && (
            <span className="item-stores">
              {row.storeIds.map((id) => (
                <StoreBadge key={id} store={storeById.get(id)} size="xs" />
              ))}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
