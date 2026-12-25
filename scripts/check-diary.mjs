import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const index = readFileSync('.diary/INDEX.md', 'utf8');
const files = readdirSync('.diary').filter(name => name !== 'INDEX.md');
const seen = new Set();
for (const file of files) {
  assert.match(file, /^\d{4}-[\w-]+\.md$/);
  const id = Number(file.slice(0, 4));
  assert(!seen.has(id), 'Duplicate diary number ' + id);
  seen.add(id);
  assert(index.split(/\r?\n/).includes('[' + id + ']: ' + file), 'Missing reference for ' + file);
  assert(index.includes('][' + id + ']'), 'Unindexed entry ' + file);
}
for (const file of ['README.md','AGENTS.md', ...readdirSync('.diary').map(name => join('.diary', name))]) {
  const content = readFileSync(file, 'utf8');
  for (const [, ref, inline] of content.matchAll(/^\[\d+\]: (\S+)|\]\(([^)]+)\)/gm)) {
    const dest = ref ?? inline;
    if (!/^(https?:|mailto:|#)/.test(dest)) {
      assert(existsSync(join(dirname(file), dest.split('#')[0])), file + ': missing ' + dest);
    }
  }
}
console.log('Checked links and index coverage for %d entries.', files.length);
