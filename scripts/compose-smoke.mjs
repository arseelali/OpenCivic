// Only exercise the disposable Compose volume on a hosted CI runner.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const phase = process.argv[2];
const origin = 'http://127.0.0.1:3000';
const email = 'operator@example.org';
const password = 'Synthetic-check-928';
let cookie = '';
let csrf;
async function visit(path, fields) {
  const r = await fetch(origin + path, {
    redirect:'manual', headers:{cookie}, method: fields ? 'POST' : 'GET',
    body: fields ? new URLSearchParams({csrf, ...fields}) : undefined,
  });
  assert.equal(r.status, fields ? 303 : 200, path);
  cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie;
  const html = await r.text();
  csrf = html.match(/name="csrf" value="([^"]+)"/)?.[1] ?? csrf;
  return html;
}
if (phase === 'setup') {
  await visit('/setup');
  const key = readFileSync(join(process.env.DATA_DIR, 'setup-key.txt'), 'utf8');
  await visit('/setup',{key, organization:'CI pantry', chapter:'Main', zone:'UTC'});
  await visit('/setup/operator',{name:'Synthetic operator',email,password,confirmation:password});
} else {
  assert.equal(phase,'login');
  await visit('/login');
  await visit('/login',{email,password});
}
assert.ok((await visit('/')).includes('CI pantry'));
