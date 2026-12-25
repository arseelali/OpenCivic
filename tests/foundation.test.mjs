import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fixture } from './fixture.mjs';

function client(site) {
  let cookie = '';
  let csrf;
  return async (path, fields, status = fields ? 303 : 200) => {
    const response = await fetch(site.url + path, {
      method: fields ? 'POST' : 'GET', redirect: 'manual',
      headers: { cookie },
      body: fields ? new URLSearchParams({ csrf, ...fields }) : undefined,
    });
    const html = await response.text();
    const fresh = response.headers.get('set-cookie');
    if (fresh) {
      assert.match(fresh, /HttpOnly/);
      cookie = fresh.split(';')[0];
    }
    csrf = html.match(/name="csrf" value="([^"]+)"/)?.[1] ?? csrf;
    assert.equal(response.status, status, path + ': ' + html.slice(0,100));
    return html;
  };
}

const account = { name: 'Jordan', email: 'jordan@example.org',
  password: 'Fixture-password1', confirmation: 'Fixture-password1' };
const org = { organization: 'Food & Friends', chapter: 'Central', zone: 'UTC' };

test('first-run setup closes atomically, accounts persist and sessions expire on restart', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const a = client(site);
  const b = client(site);
  await a('/setup');
  await b('/setup');
  await a('/setup', { ...org, key: site.key, csrf: 'expired' }, 403);
  await a('/setup', { ...org, key: 'bad' }, 422);
  await a('/setup', { ...org, key: site.key });
  await b('/setup', { ...org, key: site.key });
  for (const password of ['Ab2!', 'all-lowercase1', 'ALL-UPPERCASE1', 'No-number-here', 'NoSymbolsHere1']) {
    const error = await a('/setup/operator', { ...account, password, confirmation: password }, 422);
    assert.match(error, /Password requirements missing/);
    assert.ok(!error.includes(password));
  }
  const { confirmation, ...unconfirmed } = account;
  await a('/setup/operator', unconfirmed, 422);
  await a('/setup/operator', { ...account, confirmation: 'different' }, 422);
  await Promise.all([a('/setup/operator', account), b('/setup/operator', account)]);
  assert.equal(existsSync(join(site.directory,'setup-key.txt')), false);
  await site.restart();
  await a('/', null, 302);
  await a('/setup', null, 303);
  await a('/login');
  await a('/login', { ...account, password: 'incorrect-password' }, 401);
  await a('/login', account);
  const home = await a('/');
  assert.match(home, /Food &amp; Friends/);
  assert.match(home, /Server operator/);
  await a('/logout', {});
  await a('/', null, 302);
});

test('rotating a code blocks new joins with the old code and limits member access', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const admin = client(site);
  const member = client(site);
  await admin('/setup');
  await admin('/setup', { ...org, key: site.key });
  await admin('/setup/operator', account);
  const code = html => html.match(/<code>([^<]+)<\/code>/)[1];
  const old = code(await admin('/'));
  await admin('/chapters', { chapter: 'South' });
  await admin('/chapters', { chapter: 'south' }, 422);
  await admin('/chapters/1/rotate', {});
  const fresh = code(await admin('/'));
  assert.notEqual(old, fresh);
  const details = { ...account, email: 'maya@example.org', name: 'Maya' };
  await member('/join');
  await member('/join', { ...details, code: fresh, confirmation: '' }, 422);
  await member('/join', { ...details, code: old }, 422);
  await member('/join', { ...details, code: fresh });
  const home = await member('/');
  assert.match(home, /Central/);
  assert.ok(!home.includes(fresh) && !home.includes('South'));
  await member('/chapters', { chapter: 'North' }, 403);
  await member('/chapters/1/rotate', {}, 403);
  await admin('/chapters/1/rotate', {});
  assert.match(await member('/'), /Membership confirmed/);
});

test('a snapshot restores the operator and chapter to an empty data directory only', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const admin = client(site);
  await admin('/setup');
  await admin('/setup', { ...org, key: site.key });
  await admin('/setup/operator', account);
  const restoreDir = join(site.directory, 'recovered');
  function snapshot(action, directory) {
    return spawnSync(process.execPath,
      ['scripts/snapshot.mjs', action, join(site.directory, 'copy.sqlite')],
      { env: { ...process.env, DATA_DIR: directory }, encoding: 'utf8' });
  }
  const save = snapshot('save', site.directory);
  assert.equal(save.status, 0, save.stderr);
  assert.match(snapshot('restore', site.directory).stderr, /EEXIST/);
  const restore = snapshot('restore', restoreDir);
  assert.equal(restore.status, 0, restore.stderr);
  await site.restart(restoreDir);
  await admin('/login');
  await admin('/login', account);
  assert.match(await admin('/'), /Central/);
});
