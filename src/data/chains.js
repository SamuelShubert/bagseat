// Supermarkets and shops common in Belgium, shown on first launch.
// Colours are close to each chain's own colour so they're easy to recognise in the list.
// The "letter" badge is drawn by the app; no official logos are used.
export const CHAINS = [
  { chainKey: 'albert-heijn', name: 'Albert Heijn', letter: 'AH', color: '#00a0e2' },
  { chainKey: 'jumbo', name: 'Jumbo', letter: 'JU', color: '#ffd200' },
  { chainKey: 'delhaize', name: 'Delhaize', letter: 'DH', color: '#d6001c' },
  { chainKey: 'colruyt', name: 'Colruyt', letter: 'CO', color: '#ee7203' },
  { chainKey: 'carrefour', name: 'Carrefour', letter: 'CF', color: '#1e5aa8' },
  { chainKey: 'lidl', name: 'Lidl', letter: 'LI', color: '#0050aa' },
  { chainKey: 'aldi', name: 'Aldi', letter: 'AL', color: '#1a2c6b' },
  { chainKey: 'okay', name: 'OKay', letter: 'OK', color: '#e30613' },
  { chainKey: 'spar', name: 'Spar', letter: 'SP', color: '#00843d' },
  { chainKey: 'intermarche', name: 'Intermarché', letter: 'IM', color: '#c4161c' },
  { chainKey: 'bio-planet', name: 'Bio-Planet', letter: 'BP', color: '#6fb02a' },
  { chainKey: 'kruidvat', name: 'Kruidvat', letter: 'KV', color: '#c8102e' },
  { chainKey: 'action', name: 'Action', letter: 'AC', color: '#0090d7' },
  { chainKey: 'hema', name: 'HEMA', letter: 'HE', color: '#e4002b' },
];

// Colours offered for stores the user adds themselves.
export const CUSTOM_COLORS = ['#a8c686', '#93a3bc', '#e8a87c', '#c38d9e', '#7fc8c8', '#f2d06b', '#b49fdc', '#e07a5f'];

export function lettersFor(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || '?';
}
