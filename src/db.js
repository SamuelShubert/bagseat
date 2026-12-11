import Dexie from 'dexie';

// Everything is stored on the phone in IndexedDB. Nothing is sent to a server.
//
// stores   - supermarkets the user shops at: { name, color, letter, chainKey?, order }
// lists    - grocery lists: { name, createdAt }
// items    - a product on a list: { listId, productId, qty, note, storeIds[], checked, createdAt, checkedAt? }
// products - things the user buys, remembered for "buy again" and barcodes:
//            { name, nameKey, barcode?, brand?, image?, quantity?, lastBoughtAt?, timesBought, lastStoreIds[] }
// offers   - a product at one store: { productId, storeId, price?, url?, updatedAt }
// settings - small key/value pairs: { key, value }
export const db = new Dexie('bagseat');

db.version(1).stores({
  stores: '++id, order',
  lists: '++id, createdAt',
  items: '++id, listId, productId, *storeIds',
  products: '++id, &barcode, nameKey, lastBoughtAt',
  offers: '++id, &[productId+storeId], productId, storeId',
  settings: 'key',
});

export function nameKey(name) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/* ---------- Settings ---------- */

export async function getSetting(key) {
  const row = await db.settings.get(key);
  return row ? row.value : null;
}

export function setSetting(key, value) {
  return db.settings.put({ key, value });
}

/* ---------- Stores ---------- */

export async function addStores(stores) {
  const last = await db.stores.orderBy('order').last();
  let order = last ? last.order + 1 : 0;
  const rows = stores.map((store) => ({
    name: store.name.trim(),
    color: store.color,
    letter: store.letter,
    chainKey: store.chainKey ?? null,
    order: order++,
  }));
  return db.stores.bulkAdd(rows);
}

export function updateStore(id, changes) {
  return db.stores.update(id, changes);
}

export function deleteStore(id) {
  return db.transaction('rw', db.stores, db.items, db.offers, db.products, async () => {
    await db.stores.delete(id);
    await db.offers.where('storeId').equals(id).delete();
    await db.items
      .where('storeIds')
      .equals(id)
      .modify((item) => {
        item.storeIds = item.storeIds.filter((storeId) => storeId !== id);
      });
    await db.products.toCollection().modify((product) => {
      if (product.lastStoreIds?.includes(id)) {
        product.lastStoreIds = product.lastStoreIds.filter((storeId) => storeId !== id);
      }
    });
  });
}

/* ---------- Lists ---------- */

export function addList(name) {
  return db.lists.add({ name: name.trim(), createdAt: Date.now() });
}

export function renameList(id, name) {
  return db.lists.update(id, { name: name.trim() });
}

export function deleteList(id) {
  return db.transaction('rw', db.lists, db.items, async () => {
    await db.items.where('listId').equals(id).delete();
    await db.lists.delete(id);
  });
}

/* ---------- Products ---------- */

// Finds a product by barcode, or by name when there is no barcode, and creates it when it is new.
export async function findOrCreateProduct({ name, barcode, brand, image, quantity }) {
  const key = nameKey(name);
  return db.transaction('rw', db.products, async () => {
    let product = null;
    if (barcode) {
      product = await db.products.where('barcode').equals(barcode).first();
    } else {
      // Only match products without a barcode, so "Cola" typed by hand doesn't merge with a scanned one.
      product = await db.products
        .where('nameKey')
        .equals(key)
        .filter((p) => !p.barcode)
        .first();
    }

    if (product) {
      const changes = {};
      if (name.trim() && name.trim() !== product.name) {
        changes.name = name.trim();
        changes.nameKey = key;
      }
      if (brand && !product.brand) changes.brand = brand;
      if (image && !product.image) changes.image = image;
      if (quantity && !product.quantity) changes.quantity = quantity;
      if (Object.keys(changes).length) await db.products.update(product.id, changes);
      return { ...product, ...changes };
    }

    const row = {
      name: name.trim(),
      nameKey: key,
      timesBought: 0,
      lastStoreIds: [],
    };
    if (barcode) row.barcode = barcode;
    if (brand) row.brand = brand;
    if (image) row.image = image;
    if (quantity) row.quantity = quantity;
    const id = await db.products.add(row);
    return { ...row, id };
  });
}

export function updateProduct(id, changes) {
  const next = { ...changes };
  if (next.name !== undefined) {
    next.name = next.name.trim();
    next.nameKey = nameKey(next.name);
  }
  return db.products.update(id, next);
}

/* ---------- Items ---------- */

// Adds a product to a list. If it's already on the list and not checked off,
// the quantity goes up and the stores are merged instead of adding a duplicate.
export async function addItem({ listId, productId, storeIds = [], qty = 1, note = '' }) {
  return db.transaction('rw', db.items, async () => {
    const existing = await db.items
      .where('listId')
      .equals(listId)
      .filter((item) => item.productId === productId && !item.checked)
      .first();

    if (existing) {
      const mergedStores = [...new Set([...existing.storeIds, ...storeIds])];
      await db.items.update(existing.id, { qty: existing.qty + qty, storeIds: mergedStores });
      return existing.id;
    }

    return db.items.add({
      listId,
      productId,
      qty,
      note,
      storeIds,
      checked: false,
      createdAt: Date.now(),
    });
  });
}

export function updateItem(id, changes) {
  return db.items.update(id, changes);
}

export function deleteItem(id) {
  return db.items.delete(id);
}

// Checking an item off also remembers it for "buy again" and which stores it came from.
export function setChecked(item, checked) {
  return db.transaction('rw', db.items, db.products, async () => {
    await db.items.update(item.id, { checked, checkedAt: checked ? Date.now() : null });
    if (checked) {
      const product = await db.products.get(item.productId);
      if (product) {
        await db.products.update(product.id, {
          lastBoughtAt: Date.now(),
          timesBought: (product.timesBought ?? 0) + 1,
          lastStoreIds: item.storeIds.length ? item.storeIds : (product.lastStoreIds ?? []),
        });
      }
    }
  });
}

export function clearChecked(listId) {
  return db.items
    .where('listId')
    .equals(listId)
    .filter((item) => item.checked)
    .delete();
}

/* ---------- Offers (price + link per store) ---------- */

// Saves the price and/or product link of a product at one store. Empty values remove the offer.
export async function saveOffer(productId, storeId, { price, url }) {
  const existing = await db.offers.where('[productId+storeId]').equals([productId, storeId]).first();
  const hasPrice = typeof price === 'number' && !Number.isNaN(price);
  const cleanUrl = url?.trim() || null;

  if (!hasPrice && !cleanUrl) {
    if (existing) await db.offers.delete(existing.id);
    return;
  }

  const row = {
    productId,
    storeId,
    price: hasPrice ? price : null,
    url: cleanUrl,
    updatedAt: Date.now(),
  };
  if (existing) {
    await db.offers.update(existing.id, row);
  } else {
    await db.offers.add(row);
  }
}

/* ---------- Onboarding ---------- */

export async function finishOnboarding(stores) {
  await db.transaction('rw', db.stores, db.lists, db.settings, async () => {
    if (stores.length) await addStores(stores);
    if ((await db.lists.count()) === 0) {
      const listId = await addList('Groceries');
      await setSetting('activeListId', listId);
    }
    await setSetting('onboarded', true);
  });
}
