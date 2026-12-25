import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { openStore } from './store.ts';

const directory = resolve(process.env.DATA_DIR ?? 'data');
if (!existsSync(resolve(directory, 'opencivic.sqlite'))) throw new Error('No installation found.');
const db = openStore(directory);
try {
  const code = db.recovery();
  if (!code) throw new Error('Finish setup first.');
  console.log('Operator reset code for /reset (private, valid for 15 minutes):', code);
} finally {
  db.close();
}
