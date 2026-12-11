import { textOn } from '../lib/format.js';

// Coloured square with the store's letters, e.g. "AH" in blue.
export default function StoreBadge({ store, size = 'md' }) {
  if (!store) return null;
  return (
    <span
      className={`store-badge store-badge--${size}`}
      style={{ background: store.color, color: textOn(store.color) }}
      title={store.name}
      aria-label={store.name}
    >
      {store.letter}
    </span>
  );
}
