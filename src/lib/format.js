const euro = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' });

export function formatPrice(value) {
  return euro.format(value);
}

// Accepts "2,49", "2.49", "€ 2,49". Returns null when empty, NaN when it isn't a number.
export function parsePrice(text) {
  const clean = String(text ?? '')
    .replace(/[€\s]/g, '')
    .replace(',', '.');
  if (!clean) return null;
  const value = Number(clean);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : NaN;
}

// Black or white text, whichever reads better on the given background colour.
export function textOn(hex) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.4 ? '#111111' : '#ffffff';
}

export function isHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
