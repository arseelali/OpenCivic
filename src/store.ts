import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hoursStore } from './hours.ts';
import { expireRemovals } from './removals.ts';

export interface Organization { name: string; chapter: string; zone: string }
export interface Account { name: string; email: string; passwordHash: string }
export interface User {
  status:string;
  id: number;
  chapter_id: number;
  revision: number;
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
    if (version === 13 || version === 12 || version === 11 || version === 10 || version === 9 || version === 8 || version === 7 || version === 6 || version === 5) return;
    if (version === 4) return;
    if (version === 3) {
      migrateHours();
      return;
    }
    if (version !== 0 && version !== 1 && version !== 2) throw new Error('Unsupported database version');
    if (version === 0) db.exec(`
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
    if (version !== 2) db.exec(`
      ALTER TABLE accounts ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE audit ADD COLUMN target INTEGER;
      CREATE TABLE resets (
        digest TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id),
        expires INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX account_chapter ON accounts(chapter_id);
      PRAGMA user_version = 2;
    `);
    db.exec(`
      CREATE TABLE hours (
        id TEXT PRIMARY KEY, member INTEGER NOT NULL REFERENCES accounts(id),
        chapter INTEGER NOT NULL REFERENCES chapters(id),
        status TEXT NOT NULL, minutes INTEGER CHECK(minutes >= 0),
        activity TEXT NOT NULL, service_date TEXT NOT NULL, details TEXT NOT NULL,
        revision INTEGER NOT NULL, updated INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX member_hours ON hours(member,updated DESC);
      PRAGMA user_version = 3;
    `);
    migrateHours();
  });
  function migrateHours() {
    db.exec(`
      CREATE TABLE categories (name TEXT PRIMARY KEY COLLATE NOCASE) STRICT;
      CREATE TABLE hour_history (
        entry TEXT REFERENCES hours(id), revision INTEGER, actor INTEGER,
        status TEXT, details TEXT, updated INTEGER, PRIMARY KEY(entry,revision)
      ) STRICT;
      PRAGMA user_version = 4;
    `);
  }

  transaction(() => {
    if (db.prepare('PRAGMA user_version').get()!.user_version === 4) db.exec(`
      CREATE TABLE evidence(id TEXT PRIMARY KEY, entry TEXT NOT NULL REFERENCES hours(id),
        filename TEXT NOT NULL, content BLOB NOT NULL) STRICT;
      CREATE INDEX evidence_entry ON evidence(entry);
      CREATE TABLE hour_policy(id INTEGER PRIMARY KEY CHECK(id=1), required INTEGER DEFAULT 0,
        files INTEGER DEFAULT 5, mb INTEGER DEFAULT 10) STRICT;
      INSERT INTO hour_policy(id) VALUES (1);
      PRAGMA user_version=5;
    `);
  });
  transaction(() => {
    if (db.prepare('PRAGMA user_version').get()!.user_version === 5) db.exec(`
      ALTER TABLE hour_policy ADD COLUMN self_approve INTEGER DEFAULT 1;
      CREATE TABLE decisions(entry TEXT REFERENCES hours(id), revision INTEGER, action TEXT, reason TEXT, before_minutes INTEGER, after_minutes INTEGER, PRIMARY KEY(entry, revision)) STRICT;
      CREATE TABLE private_notes(entry TEXT REFERENCES hours(id), actor INTEGER, body TEXT, updated INTEGER) STRICT;
      PRAGMA user_version=6;
    `);
  });
  transaction(() => {
    if (db.prepare('PRAGMA user_version').get()!.user_version === 6) db.exec(`
      ALTER TABLE hour_policy ADD COLUMN deadline INTEGER DEFAULT 0;
      ALTER TABLE hour_policy ADD COLUMN daily INTEGER DEFAULT 0;
      CREATE INDEX service_day ON hours(member,service_date);
      PRAGMA user_version=7;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===7) db.exec(`
      CREATE TABLE member_settings(prefix TEXT, photos INTEGER) STRICT;
      INSERT INTO member_settings VALUES('OC',1);
      CREATE TABLE profiles(account INTEGER PRIMARY KEY REFERENCES accounts(id), bio TEXT DEFAULT '',
        photo BLOB, mime TEXT, version INTEGER DEFAULT 0) STRICT;
      INSERT INTO profiles(account) SELECT id FROM accounts;
      CREATE TRIGGER make_profile AFTER INSERT ON accounts BEGIN
        INSERT INTO profiles(account) VALUES(new.id);
      END;
      PRAGMA user_version=8;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===8) db.exec(`
      ALTER TABLE profiles ADD COLUMN status TEXT DEFAULT 'active';
      ALTER TABLE profiles ADD COLUMN reason TEXT DEFAULT '';
      ALTER TABLE profiles ADD COLUMN until_time INTEGER;
      PRAGMA user_version=9;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===9) db.exec(`
      CREATE TABLE moves(id INTEGER PRIMARY KEY,account INTEGER,source INTEGER,destination INTEGER,day TEXT) STRICT;
      CREATE TABLE requests(account INTEGER PRIMARY KEY,destination INTEGER,requested INTEGER) STRICT;
      PRAGMA user_version=10;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===10) db.exec(`
      CREATE TABLE fields(id INTEGER PRIMARY KEY,scope TEXT,label TEXT,kind TEXT,options TEXT,staff INTEGER,
        required INTEGER,enabled INTEGER,position INTEGER,parent INTEGER,expected TEXT) STRICT;
      CREATE TABLE answers(subject TEXT,field INTEGER,value TEXT,content BLOB,PRIMARY KEY(subject,field)) STRICT;
      PRAGMA user_version=11;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===11) db.exec(`
      CREATE TABLE imported(key TEXT PRIMARY KEY,entry TEXT UNIQUE) STRICT;
      PRAGMA user_version=12;
    `);
  });
  transaction(()=>{
    if(db.prepare('PRAGMA user_version').get()!.user_version===12) db.exec(`
      ALTER TABLE member_settings ADD COLUMN recovery_days INTEGER DEFAULT 30;
      CREATE TABLE removals(account INTEGER PRIMARY KEY,previous TEXT,deadline INTEGER) STRICT;
      CREATE TABLE anonymous_hours(chapter INTEGER,day TEXT,minutes INTEGER,PRIMARY KEY(chapter,day)) STRICT;
      PRAGMA user_version=13;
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

  const digest = (value: string) => createHash('sha256').update(value).digest('hex');
  // Short codes live only in this server connection, never in snapshots.
  db.exec(`CREATE TEMP TABLE email_codes (
    account INTEGER PRIMARY KEY, digest TEXT NOT NULL,
    expires INTEGER NOT NULL, attempts INTEGER NOT NULL, issued INTEGER NOT NULL
  ) STRICT`);
  function invalidate(id: number) {
    db.prepare('DELETE FROM email_codes WHERE account=?').run(id);
    db.prepare('DELETE FROM resets WHERE account=?').run(id);
    db.prepare('UPDATE accounts SET revision=revision+1 WHERE id=?').run(id);
  }
  const purge=()=>expireRemovals(db,transaction);
  purge();
  const timer=setInterval(purge,60000);
  timer.unref();
  return {
    organization,
    db,transaction,invalidate,
    hours: hoursStore(db, transaction),
    personalHours(member: number) {
      const totals = db.prepare(`SELECT
        coalesce(sum(minutes) FILTER(WHERE status='approved'),0) approved,
        coalesce(sum(minutes) FILTER(WHERE status='pending'),0) pending
        FROM hours WHERE member=?`).get(member);
      const entries = db.prepare(`SELECT id, activity, status, minutes, service_date, revision
        FROM hours WHERE member=? AND status!='deleted' ORDER BY updated DESC`).all(member);
      return { totals, entries };
    },
    close: () => { clearInterval(timer); db.close(); },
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
      return db.prepare('SELECT id,password_hash,revision FROM accounts WHERE email=?').get(email);
    },
    user(id: number) {
      return db.prepare(`SELECT a.id,a.name,a.role,a.chapter_id,a.revision,c.name AS chapter,p.status
        FROM accounts a JOIN chapters c ON c.id=a.chapter_id JOIN profiles p ON p.account=a.id WHERE a.id=?`).get(id) as User | undefined;
    },
    chapters(actor: User) {
      if (actor.role === 'member') return [];
      if (actor.role === 'chapter_officer') {
        return db.prepare('SELECT id,name,code FROM chapters WHERE id=?').all(actor.chapter_id);
      }
      return db.prepare('SELECT id,name,code FROM chapters ORDER BY name').all();
    },
    roster(actor: User) {
      if (actor.role === 'member') return [];
      const scope = actor.role === 'chapter_officer' ? actor.chapter_id : null;
      return db.prepare(`SELECT a.id,a.name,a.role,a.email,c.name AS chapter,p.status,
        EXISTS(SELECT 1 FROM requests WHERE account=a.id) AS requested
        FROM profiles p JOIN accounts a ON p.account=a.id JOIN chapters c ON c.id=a.chapter_id
        WHERE p.status!='removed' AND (? IS NULL OR a.chapter_id=?) ORDER BY c.name,a.name`).all(scope, scope);
    },
    settings(actor: User, name: string, zone: string) {
      transaction(() => {
        db.prepare('UPDATE organization SET name=?,zone=? WHERE id=1').run(name, zone);
        audit.run(actor.id, 'settings', actor.chapter_id);
      });
    },
    assign(actor: User, target: number, role: User['role']) {
      return transaction(() => {
        const current = this.user(actor.id);
        const other = this.user(target);
        if (!current || current.revision !== actor.revision || !other ||
            current.status!=='active' || other.status!=='active' ||
            other.id === actor.id || other.role === 'operator') return false;
        if (current.role !== 'operator' && !(current.role === 'org_officer' &&
            other.role !== 'org_officer' && (role === 'chapter_officer' || role === 'member'))) return false;
        if (role === 'operator') {
          if (other.role !== 'org_officer') return false;
          db.prepare("UPDATE accounts SET role='org_officer' WHERE id=?").run(actor.id);
          invalidate(actor.id);
        }
        db.prepare('UPDATE accounts SET role=? WHERE id=?').run(role, target);
        invalidate(target);
        db.prepare('INSERT INTO audit(actor,action,chapter_id,target) VALUES(?,?,?,?)')
          .run(actor.id, 'assign_' + role, other.chapter_id, target);
        return true;
      });
    },
    confirm(actor: User) {
      return db.prepare('SELECT password_hash FROM accounts WHERE id=?').get(actor.id)?.password_hash as string;
    },
    emailCode(email: string) {
      return transaction(() => {
        const row = db.prepare('SELECT id FROM accounts WHERE email=?').get(email);
        if (!row) return;
        const now = Date.now();
        db.prepare('DELETE FROM email_codes WHERE expires<=?').run(now);
        const prior = db.prepare('SELECT * FROM email_codes WHERE account=?').get(row.id);
        if (prior && (Number(prior.issued) + 60000 > now || !prior.attempts)) return;
        const code = randomInt(1_000_000).toString().padStart(6, '0');
        db.prepare('INSERT OR REPLACE INTO email_codes VALUES (?,?,?,?,?)')
          .run(row.id, digest(code), now + 900000, prior?.attempts ?? 5, now);
        return code;
      });
    },
    recovery() {
      return transaction(() => {
        const row = db.prepare("SELECT id,chapter_id FROM accounts WHERE role='operator'").get();
        if (!row) return;
        const code = randomBytes(18).toString('base64url');
        db.prepare('DELETE FROM resets WHERE expires<=?').run(Date.now());
        db.prepare('INSERT INTO resets VALUES(?,?,?)').run(digest(code), row.id, Date.now()+900000);
        audit.run(row.id, 'local_recovery_requested', row.chapter_id);
        return code;
      });
    },
    reset(code: string, passwordHash: string, email?: string) {
      return transaction(() => {
        let row;
        if (/^[0-9]{6}$/.test(code) && email) {
          row = db.prepare(`SELECT a.id,a.email,c.digest FROM accounts a
            JOIN email_codes c ON c.account=a.id
            WHERE a.email=? AND c.expires>? AND c.attempts>0`).get(email, Date.now());
          if (row && row.digest !== digest(code)) {
            db.prepare('UPDATE email_codes SET attempts=attempts-1 WHERE account=?').run(row.id);
            return;
          }
        } else if (code.length === 24) {
          row = db.prepare(`SELECT a.id,a.email FROM accounts a JOIN resets r ON r.account=a.id
            WHERE r.digest=? AND r.expires>?`).get(digest(code), Date.now());
        }
        if (!row) return;
        const id = Number(row.id);
        db.prepare('UPDATE accounts SET password_hash=? WHERE id=?').run(passwordHash, id);
        invalidate(id);
        audit.run(id, 'password_reset', this.user(id)!.chapter_id);
        return String(row.email);
      });
    },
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
    join(account: Account, code: string,save?:(key:string)=>void) {
      return transaction(() => {
        const chapter = db.prepare('SELECT id FROM chapters WHERE code=?').get(code);
        if (!chapter || this.credentials(account.email)) return;
        const id=createAccount(account, Number(chapter.id), 'member');
        save?.('p'+id);
        return id;
      });
    },
  };
}
