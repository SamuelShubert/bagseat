// Product lookup by barcode in Open Food Facts, a free and open product database.
// Data: Open Food Facts contributors, ODbL licence (credited in Settings).
const FIELDS = [
  'product_name',
  'product_name_nl',
  'product_name_en',
  'product_name_fr',
  'brands',
  'quantity',
  'image_front_small_url',
  'image_front_url',
].join(',');

// Returns { name, brand, quantity, image } or null when the barcode isn't in the database.
// Throws when the lookup itself fails (offline, server error).
export async function lookupBarcode(barcode) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`;
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);

  const json = await response.json();
  if (json.status !== 1 || !json.product) return null;

  const p = json.product;
  const name = p.product_name_nl || p.product_name_en || p.product_name || p.product_name_fr || '';
  const brand = (p.brands || '').split(',')[0].trim();
  return {
    name: name.trim(),
    brand: brand || null,
    quantity: p.quantity?.trim() || null,
    image: p.image_front_small_url || p.image_front_url || null,
  };
}
