import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../dist/app.js';

export async function fixture(deliver) {
  const directory = mkdtempSync(join(tmpdir(), 'opencivic-'));
  async function start(location = directory) {
    const instance = createApp(location, false, deliver);
    const server = instance.app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
      url: 'http://127.0.0.1:' + server.address().port,
      async stop() {
        await new Promise(resolve => {
          server.close(resolve);
          server.closeAllConnections();
        });
        instance.close();
      },
    };
  }
  let current = await start();
  return {
    get url() { return current.url; },
    key: readFileSync(join(directory, 'setup-key.txt'), 'utf8'),
    directory,
    async restart(location) { await current.stop(); current = await start(location); },
    async cleanup() {
      await current.stop();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
