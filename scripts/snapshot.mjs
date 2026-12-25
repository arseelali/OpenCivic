import { mkdirSync, openSync, closeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const [action, file] = process.argv.slice(2);
if (!['save', 'restore'].includes(action) || !file) {
  throw new Error('Use npm run snapshot -- save|restore <snapshot.sqlite>');
}
const live = resolve(process.env.DATA_DIR ?? 'data', 'opencivic.sqlite');
const [source, target] = action === 'save' ? [live, resolve(file)] : [resolve(file), live];
const db = new DatabaseSync(source, { readOnly: true });
try {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].includes(version) ||
      !db.prepare('SELECT id FROM organization WHERE id=1').get() ||
      db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').get()) {
    throw new Error('Expected a healthy, initialized OpenCivic database.');
  }
  mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
  // Reserve a new destination exclusively so an existing file is never replaced.
  closeSync(openSync(target, 'wx', 0o600));
  db.prepare('VACUUM INTO ?').run(target);
  if (version >= 2) {
    const copy = new DatabaseSync(target);
    try { copy.exec('DELETE FROM resets'); } finally { copy.close(); }
  }
  console.log('Database snapshot written to', target);
} finally {
  db.close();
}
