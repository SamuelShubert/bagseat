import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { CHAINS, CUSTOM_COLORS, lettersFor } from '../data/chains.js';
import StoreBadge from './StoreBadge.jsx';

// Grid of Belgian chains to tap, plus a field to add a shop that isn't listed.
// `selected` is an array of store drafts: { chainKey?, name, letter, color }.
// Chains in `hideChainKeys` (already added) are not shown.
export default function StorePicker({ selected, onChange, hideChainKeys = [] }) {
  const [customName, setCustomName] = useState('');
  const [customColor, setCustomColor] = useState(CUSTOM_COLORS[0]);

  const chains = CHAINS.filter((chain) => !hideChainKeys.includes(chain.chainKey));
  const customs = selected.filter((store) => !store.chainKey);

  function isSelected(chain) {
    return selected.some((store) => store.chainKey === chain.chainKey);
  }

  function toggleChain(chain) {
    if (isSelected(chain)) {
      onChange(selected.filter((store) => store.chainKey !== chain.chainKey));
    } else {
      onChange([...selected, { ...chain }]);
    }
  }

  function addCustom(event) {
    event.preventDefault();
    const name = customName.trim();
    if (!name) return;
    const exists = selected.some((store) => store.name.toLowerCase() === name.toLowerCase());
    if (!exists) {
      onChange([...selected, { chainKey: null, name, letter: lettersFor(name), color: customColor }]);
    }
    setCustomName('');
    // Next custom store gets the next colour, so they don't all look the same.
    const next = CUSTOM_COLORS[(CUSTOM_COLORS.indexOf(customColor) + 1) % CUSTOM_COLORS.length];
    setCustomColor(next);
  }

  function removeCustom(name) {
    onChange(selected.filter((store) => store.chainKey || store.name !== name));
  }

  return (
    <div className="store-picker">
      <div className="chain-grid">
        {chains.map((chain) => {
          const on = isSelected(chain);
          return (
            <button
              key={chain.chainKey}
              type="button"
              className={`chain-chip${on ? ' is-on' : ''}`}
              aria-pressed={on}
              onClick={() => toggleChain(chain)}
            >
              <StoreBadge store={chain} />
              <span className="chain-chip-name">{chain.name}</span>
              <span className="chain-chip-check" aria-hidden="true">
                {on && <Check size={16} strokeWidth={3} />}
              </span>
            </button>
          );
        })}
        {customs.map((store) => (
          <button
            key={`custom-${store.name}`}
            type="button"
            className="chain-chip is-on"
            aria-pressed="true"
            onClick={() => removeCustom(store.name)}
            title="Tap to remove"
          >
            <StoreBadge store={store} />
            <span className="chain-chip-name">{store.name}</span>
            <span className="chain-chip-check" aria-hidden="true">
              <Check size={16} strokeWidth={3} />
            </span>
          </button>
        ))}
      </div>

      <form className="custom-store" onSubmit={addCustom}>
        <label className="field-label" htmlFor="custom-store-name">
          Shop not listed?
        </label>
        <div className="custom-store-row">
          <input
            id="custom-store-name"
            className="input"
            placeholder="e.g. Turkish market on the corner"
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            maxLength={40}
          />
          <button type="submit" className="btn btn--ghost" disabled={!customName.trim()}>
            <Plus size={18} /> Add
          </button>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {CUSTOM_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={color === customColor}
              aria-label={`Colour ${color}`}
              className={`swatch${color === customColor ? ' is-on' : ''}`}
              style={{ background: color }}
              onClick={() => setCustomColor(color)}
            />
          ))}
        </div>
      </form>
    </div>
  );
}
