import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { parseCookie } from 'cookie';
import type { Request, Response } from 'express';
import type { Organization } from './store.ts';

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hash(password: string) {
  const salt = randomBytes(16).toString('hex');
  return 'scrypt-v1:' + salt + ':' + (await derive(password, salt)).toString('hex');
}

export async function matches(password: string, stored?: string) {
  const [version, salt, digest] = stored?.split(':') ?? [];
  const attempt = await derive(password, salt ?? 'missing-account');
  return version === 'scrypt-v1' && timingSafeEqual(attempt, Buffer.from(digest, 'hex'));
}

export interface Session {
  csrf: string;
  expires: number;
  userId?: number;
  revision?: number;
  setup?: Organization;
  notice?: string;
  resetEmail?: string;
}

// Single-process v0.1 sessions. A restart deliberately signs everyone out.
export function sessions(secure: boolean) {
  const active = new Map<string, Session>();
  const cookie = secure ? '__Host-opencivic' : 'opencivic';
  const token = () => randomBytes(32).toString('hex');
  const lifetime = 8 * 3600 * 1000;
  const current = (req: Request) => parseCookie(req.headers.cookie ?? '')[cookie] ?? '';
  function renew(req: Request, res: Response, userId?: number, revision = 0) {
    active.delete(current(req));
    const id = token();
    const session: Session = { csrf: token(), expires: Date.now() + lifetime, userId, revision };
    if (active.size >= 5000) active.delete(active.keys().next().value!);
    active.set(id, session);
    res.cookie(cookie, id, { secure, sameSite: 'lax', httpOnly: true, maxAge: lifetime });
    return session;
  }
  return {
    renew,
    lookup(req: Request) {
      const row = active.get(current(req));
      if (row && row.expires > Date.now()) return row;
      active.delete(current(req));
    },
  };
}
