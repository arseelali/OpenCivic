import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface Organization { name: string; chapter: string; zone: string }
export interface Account { name: string; email: string; passwordHash: string }
export interface User {
  id: number;
  name: string;
  chapter: string;
  role: 'operator' | 'member' | 'chapter_officer' | 'org_officer';
}

function invite() {
  return randomBytes(12).toString('base64url');
}

export function openStore(directory: string) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, 'opencivic.sqlite'));
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

  function transaction<T>(operation: () => T) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  transaction(() => {
    const version = db.prepare('PRAGMA user_version').get()!.user_version;
    if (version === 1) return;
    if (version !== 0) throw new Error('Unsupported database version');
    db.exec(`
      CREATE TABLE organization (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL, zone TEXT NOT NULL
      ) STRICT;
      CREATE TABLE chapters (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        code TEXT UNIQUE NOT NULL
      ) STRICT;
      CREATE TABLE accounts (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('operator','member','chapter_officer','org_officer')),
        chapter_id INTEGER NOT NULL REFERENCES chapters(id)
      ) STRICT;
      CREATE UNIQUE INDEX sole_operator ON accounts(role) WHERE role = 'operator';
      CREATE TABLE audit (
        id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        actor INTEGER NOT NULL, action TEXT NOT NULL, chapter_id INTEGER NOT NULL
      ) STRICT;
      PRAGMA user_version = 1;
    `);
  });

  const organization = () => db.prepare('SELECT name,zone FROM organization').get();
  const keyPath = join(directory, 'setup-key.txt');
  if (!organization()) {
    try {
      writeFileSync(keyPath, randomBytes(24).toString('base64url'), { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
  const audit = db.prepare('INSERT INTO audit(actor,action,chapter_id) VALUES(?,?,?)');
  const add = db.prepare('INSERT INTO chapters(name, code) VALUES(?,?)');
  function createAccount(account: Account, chapter: number, role: 'operator' | 'member') {
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO accounts(name,email,password_hash,chapter_id,role) VALUES(?,?,?,?,?)'
    ).run(account.name, account.email, account.passwordHash, chapter, role);
    audit.run(lastInsertRowid, role === 'operator' ? 'setup' : 'join', chapter);
    return Number(lastInsertRowid);
  }

  return {
    organization,
    close: () => db.close(),
    validKey: (key: string) => !organization() && key.length === 32 && readFileSync(keyPath, 'utf8') === key,
    setup(org: Organization, account: Account) {
      const id = transaction(() => {
        if (organization()) return;
        db.prepare('INSERT INTO organization VALUES(1,?,?)').run(org.name, org.zone);
        const chapter = add.run(org.chapter, invite()).lastInsertRowid;
        return createAccount(account, Number(chapter), 'operator');
      });
      // The database singleton closes setup even if cleanup fails after commit.
      if (id) {
        try { rmSync(keyPath, { force: true }); }
        catch { console.warn('Setup complete. Remove the obsolete setup-key.txt manually.'); }
      }
      return id;
    },
    credentials(email: string) {
      return db.prepare('SELECT id,password_hash FROM accounts WHERE email=?').get(email);
    },
    user(id: number) {
      return db.prepare(`SELECT a.id,a.name,a.role,c.name AS chapter
        FROM accounts a JOIN chapters c ON c.id=a.chapter_id WHERE a.id=?`).get(id) as User | undefined;
    },
    chapters: () => db.prepare('SELECT id,name,code FROM chapters ORDER BY name').all(),
    addChapter(actor: number, name: string) {
      return transaction(() => {
        if (db.prepare('SELECT id FROM chapters WHERE name=?').get(name)) return false;
        audit.run(actor, 'create_chapter', add.run(name, invite()).lastInsertRowid);
        return true;
      });
    },
    rotate(actor: number, chapter: number) {
      return transaction(() => {
        const result = db.prepare('UPDATE chapters SET code=? WHERE id=?').run(invite(), chapter);
        if (result.changes) audit.run(actor, 'rotate_code', chapter);
        return Boolean(result.changes);
      });
    },
    join(account: Account, code: string) {
      return transaction(() => {
        const chapter = db.prepare('SELECT id FROM chapters WHERE code=?').get(code);
        if (!chapter || this.credentials(account.email)) return;
        return createAccount(account, Number(chapter.id), 'member');
      });
    },
  };
}
