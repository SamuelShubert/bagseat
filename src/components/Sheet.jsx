import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Bottom sheet on phones, centred panel on wider screens. Opens when mounted:
// the parent shows it with {open && <Sheet ... />}, so the content starts fresh every time.
export default function Sheet({ title, onClose, children, footer, wide = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function handleCancel(event) {
    // Escape key: let React decide, so the parent state stays in sync.
    event.preventDefault();
    onClose();
  }

  function handleClick(event) {
    // A click on the dimmed backdrop lands on the <dialog> itself.
    if (event.target === ref.current) onClose();
  }

  return (
    <dialog ref={ref} className={`sheet${wide ? ' sheet--wide' : ''}`} onCancel={handleCancel} onClick={handleClick}>
      <div className="sheet-panel">
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
