import { db } from '../db.js';

const TABLES = ['stores', 'lists', 'items', 'products', 'offers', 'settings'];

// Saves all data as a JSON file the user can keep (e.g. in iCloud Drive / Files).
export async function exportBackup() {
  const data = {};
  for (const table of TABLES) {
    data[table] = await db.table(table).toArray();
  }
  const backup = { app: 'bagseat', version: 1, exportedAt: new Date().toISOString(), data };
  const json = JSON.stringify(backup, null, 2);
  const date = new Date().toISOString().slice(0, 10);
  const fileName = `bagseat-backup-${date}.json`;
  const file = new File([json], fileName, { type: 'application/json' });

  // On iPhone the share sheet is the nicest way to save it ("Save to Files").
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Bagseat backup' });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
      // Fall through to a normal download if sharing fails.
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Replaces all data with the contents of a backup file. Throws if the file isn't a Bagseat backup.
export async function importBackup(file) {
  const text = await file.text();
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (backup?.app !== 'bagseat' || typeof backup.data !== 'object' || backup.data === null) {
    throw new Error('This is not a Bagseat backup file.');
  }
  for (const table of TABLES) {
    if (backup.data[table] !== undefined && !Array.isArray(backup.data[table])) {
      throw new Error(`The backup is damaged ("${table}" is not a list).`);
    }
  }

  await db.transaction('rw', TABLES.map((table) => db.table(table)), async () => {
    for (const table of TABLES) {
      await db.table(table).clear();
      const rows = backup.data[table] ?? [];
      if (rows.length) await db.table(table).bulkAdd(rows);
    }
  });
}

export async function resetEverything() {
  await db.transaction('rw', TABLES.map((table) => db.table(table)), async () => {
    for (const table of TABLES) {
      await db.table(table).clear();
    }
  });
}
