import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

// All items of a list, each with its product and its offers (price/link per store).
// Updates automatically when anything in the database changes.
export function useListRows(listId) {
  return useLiveQuery(async () => {
    if (!listId) return [];
    const items = await db.items.where('listId').equals(listId).toArray();
    const productIds = [...new Set(items.map((item) => item.productId))];
    const products = await db.products.bulkGet(productIds);
    const offers = productIds.length ? await db.offers.where('productId').anyOf(productIds).toArray() : [];

    const productById = new Map(products.filter(Boolean).map((product) => [product.id, product]));
    return items.map((item) => ({
      ...item,
      product: productById.get(item.productId) ?? { id: item.productId, name: 'Unknown item', lastStoreIds: [] },
      offers: offers.filter((offer) => offer.productId === item.productId),
    }));
  }, [listId]);
}

// Price of a row at a store, or null when unknown.
export function priceAt(row, storeId) {
  const offer = row.offers.find((o) => o.storeId === storeId);
  return typeof offer?.price === 'number' ? offer.price : null;
}
