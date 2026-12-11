import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { finishOnboarding } from '../db.js';
import StorePicker from './StorePicker.jsx';

// First launch: pick the supermarkets you usually shop at.
export default function Onboarding() {
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  async function handleContinue() {
    setSaving(true);
    await finishOnboarding(selected);
  }

  return (
    <main className="onboarding">
      <div className="onboarding-head">
        <span className="onboarding-logo" aria-hidden="true">
          <ShoppingBag size={28} />
        </span>
        <h1>Where do you usually shop?</h1>
        <p className="muted">
          Pick your supermarkets. You can tag every item with a store, and filter your list per store. You can change
          this later in Settings.
        </p>
      </div>

      <StorePicker selected={selected} onChange={setSelected} />

      <div className="onboarding-foot">
        <button type="button" className="btn btn--primary btn--block" disabled={saving} onClick={handleContinue}>
          {selected.length
            ? `Continue with ${selected.length} ${selected.length === 1 ? 'store' : 'stores'}`
            : 'Skip for now'}
        </button>
      </div>
    </main>
  );
}
