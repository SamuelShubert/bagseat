import { useState } from 'react';
import { Keyboard, Loader2, RotateCcw } from 'lucide-react';
import { addItem, db, findOrCreateProduct } from '../db.js';
import { lookupBarcode } from '../lib/openFoodFacts.js';
import BarcodeScanner from './BarcodeScanner.jsx';
import Sheet from './Sheet.jsx';
import StoreToggles from './StoreToggles.jsx';

// Scan a barcode: look it up (first in your own products, then Open Food Facts),
// let the user fix the name if needed, then add it to the list.
export default function ScanSheet({ listId, stores, activeStoreId, onClose }) {
  // step: 'scan' | 'loading' | 'confirm'
  const [step, setStep] = useState('scan');
  const [barcode, setBarcode] = useState('');
  const [typed, setTyped] = useState('');
  const [source, setSource] = useState(null); // 'mine' | 'off' | 'none' | 'offline'
  const [name, setName] = useState('');
  const [brand, setBrand] = useState(null);
  const [quantity, setQuantity] = useState(null);
  const [image, setImage] = useState(null);
  const [storeIds, setStoreIds] = useState(activeStoreId ? [activeStoreId] : []);
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [addedName, setAddedName] = useState(null);

  async function handleBarcode(code) {
    const clean = code.replace(/\D/g, '');
    if (clean.length < 8) return;
    setBarcode(clean);
    setStep('loading');
    setAddedName(null);

    // 1. A product you scanned or named before.
    const mine = await db.products.where('barcode').equals(clean).first();
    if (mine) {
      setSource('mine');
      setName(mine.name);
      setBrand(mine.brand ?? null);
      setQuantity(mine.quantity ?? null);
      setImage(mine.image ?? null);
      if (!activeStoreId && mine.lastStoreIds?.length) setStoreIds(mine.lastStoreIds);
      setStep('confirm');
      return;
    }

    // 2. Open Food Facts.
    try {
      const found = await lookupBarcode(clean);
      if (found && found.name) {
        setSource('off');
        setName(found.name);
        setBrand(found.brand);
        setQuantity(found.quantity);
        setImage(found.image);
      } else {
        setSource('none');
        setName(found?.brand ?? '');
        setBrand(found?.brand ?? null);
        setQuantity(found?.quantity ?? null);
        setImage(found?.image ?? null);
      }
    } catch {
      setSource('offline');
      setName('');
      setBrand(null);
      setQuantity(null);
      setImage(null);
    }
    setStep('confirm');
  }

  function handleTyped(event) {
    event.preventDefault();
    handleBarcode(typed);
  }

  function scanAgain() {
    setStep('scan');
    setBarcode('');
    setTyped('');
    setSource(null);
    setName('');
    setQty(1);
    setStoreIds(activeStoreId ? [activeStoreId] : []);
  }

  async function handleAdd(event) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const product = await findOrCreateProduct({ name, barcode, brand, image, quantity });
    await addItem({ listId, productId: product.id, storeIds, qty });
    setSaving(false);
    setAddedName(product.name);
    setStep('scan');
    setBarcode('');
    setTyped('');
    setQty(1);
    setStoreIds(activeStoreId ? [activeStoreId] : []);
  }

  return (
    <Sheet title="Scan a barcode" onClose={onClose}>
      {step === 'scan' && (
        <>
          {addedName && <p className="notice">Added {addedName}. Scan the next one, or close.</p>}
          <BarcodeScanner key={addedName ?? 'first'} onDetected={handleBarcode} />
          <form className="inline-form" onSubmit={handleTyped}>
            <Keyboard size={20} className="muted" aria-hidden="true" />
            <input
              className="input"
              inputMode="numeric"
              placeholder="Or type the barcode number"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              aria-label="Barcode number"
            />
            <button type="submit" className="btn btn--ghost" disabled={typed.replace(/\D/g, '').length < 8}>
              Look up
            </button>
          </form>
        </>
      )}

      {step === 'loading' && (
        <div className="loading">
          <Loader2 size={28} className="spin" />
          <p className="muted">Looking up {barcode}</p>
        </div>
      )}

      {step === 'confirm' && (
        <form className="scan-confirm" onSubmit={handleAdd}>
          <div className="scan-product">
            {image && <img src={image} alt="" className="thumb thumb--lg" />}
            <div>
              <p className="muted small">Barcode {barcode}</p>
              {source === 'mine' && <p className="small">You've added this before.</p>}
              {source === 'off' && <p className="small">Found in Open Food Facts.</p>}
              {source === 'none' && <p className="small">Not found. Give it a name once, and it's remembered next time.</p>}
              {source === 'offline' && <p className="small">Couldn't look it up (offline?). Give it a name, and it's remembered.</p>}
              {(brand || quantity) && <p className="muted small">{[brand, quantity].filter(Boolean).join(' - ')}</p>}
            </div>
          </div>

          <label className="field">
            <span className="field-label">Name</span>
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Peanut butter crunchy"
              maxLength={80}
              autoFocus={source === 'none' || source === 'offline'}
              required
            />
          </label>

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

          <div className="field">
            <span className="field-label">Buy at</span>
            <StoreToggles stores={stores} value={storeIds} onChange={setStoreIds} />
          </div>

          <div className="button-row">
            <button type="button" className="btn btn--ghost" onClick={scanAgain}>
              <RotateCcw size={18} /> Scan again
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving || !name.trim()}>
              Add to list
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
