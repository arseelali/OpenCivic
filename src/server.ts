import { resolve } from 'node:path';
import { createApp } from './app.ts';
import { smtp } from './mail.ts';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 3000);
const directory = resolve(process.env.DATA_DIR ?? 'data');
const { app, close } = createApp(directory, process.env.SECURE_COOKIES === 'true', smtp());
const server = app.listen(port, host, () => {
  console.log('OpenCivic listening on %s:%s. Data directory: %s', host, port, directory);
});
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => server.close(close));
}
