import { Check } from 'lucide-react';
import StoreBadge from './StoreBadge.jsx';

// Tap stores on/off for an item.
export default function StoreToggles({ stores, value, onChange }) {
  if (stores.length === 0) {
    return <p className="muted small">No stores yet. Add them in Settings.</p>;
  }

  function toggle(id) {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }

  return (
    <div className="store-toggles">
      {stores.map((store) => {
        const on = value.includes(store.id);
        return (
          <button
            key={store.id}
            type="button"
            className={`filter-chip${on ? ' is-on' : ''}`}
            aria-pressed={on}
            onClick={() => toggle(store.id)}
          >
            <StoreBadge store={store} size="sm" />
            {store.name}
            {on && <Check size={14} strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
