import express, { type RequestHandler, type ErrorRequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { hash, matches, sessions } from './auth.ts';
import { openStore } from './store.ts';

const name = z.string().trim().min(1).max(100);
const email = z.string().trim().max(254).pipe(z.email()).transform(s => s.toLowerCase());
// The template passes these same patterns to the live checklist.
const passwordRules = [
  { label: '12–256 characters', pattern: /^.{12,256}$/u },
  { label: 'One uppercase letter', pattern: /\p{Lu}/u },
  { label: 'One lowercase letter', pattern: /\p{Ll}/u },
  { label: 'One number', pattern: /\p{Nd}/u },
  { label: 'One symbol', pattern: /[\p{P}\p{S}]/u },
];
const account = z.object({ name, email, password: z.string(), confirmation: z.string().optional() });
const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')];
const setup = z.object({ organization: name, chapter: name, zone: z.enum(zones) });

export function createApp(directory: string, secure = false) {
  const db = openStore(directory);
  const auth = sessions(secure);
  const app = express();
  app.set('view engine', 'ejs');
  app.use(helmet({ strictTransportSecurity: secure, contentSecurityPolicy: {
    directives: { 'upgrade-insecure-requests': secure ? [] : null, 'form-action': ["'self'"] },
  }}));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/assets', express.static('public'));
  app.use(express.urlencoded({ extended: false, limit: '12kb' }));
  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-8' });
  app.post(['/setup', '/setup/operator', '/login', '/join'], limit);

  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const existing = auth.lookup(req);
    if (req.method === 'POST' && (!existing || existing.csrf !== req.body?.csrf)) {
      return res.status(403).send('This form expired. Reload the page and try again.');
    }
    const session = existing ?? auth.renew(req, res);
    res.locals = { session, csrf: session.csrf, org: db.organization(),
      user: session.userId ? db.user(session.userId) : undefined,
      zones, passwordRules, values: {}, error: '', chapters: [], notice: '' };
    next();
  });

  app.get('/', (_req, res) => {
    const { org, user, session } = res.locals;
    if (!org || !user) return res.redirect(org ? '/login' : '/setup');
    res.render('home', {
      chapters: user.role === 'operator' ? db.chapters() : [],
      notice: session.notice,
    });
    delete session.notice;
  });

  app.use('/setup', (_req, res, next) => res.locals.org ? res.redirect(303, '/') : next());
  app.get('/setup', (_req, res) => {
    const draft = res.locals.session.setup;
    res.render('access', { page: 'setup', values: { ...draft, organization: draft?.name } });
  });
  app.post('/setup', (req, res) => {
    const result = setup.safeParse(req.body);
    if (!result.success || typeof req.body.key !== 'string' || !db.validKey(req.body.key)) {
      return res.status(422).render('access', { page: 'setup', values: req.body,
        error: result.success ? 'Check the setup key in setup-key.txt and try again.' :
          'Enter both names and choose a time zone.' });
    }
    const { organization, chapter, zone } = result.data;
    res.locals.session.setup = { name: organization, chapter, zone };
    res.redirect(303, '/setup/operator');
  });
  app.get('/setup/operator', (_req, res) => res.locals.session.setup
    ? res.render('access', { page: 'operator' }) : res.redirect('/setup'));

  app.use(['/login', '/join'], (_req, res, next) => {
    if (!res.locals.org || res.locals.user) return res.redirect(303, '/');
    next();
  });
  for (const page of ['login', 'join']) {
    app.get('/' + page, (_req, res) => res.render('access', { page }));
  }
  app.post(['/setup/operator', '/join'], async (req, res) => {
    const initial = req.path === '/setup/operator';
    const draft = res.locals.session.setup;
    if (initial && !draft) return res.redirect(303, '/setup');
    const result = account.safeParse(req.body);
    const fail = (error: string) => res.status(422).render('access', {
      page: initial ? 'operator' : 'join', values: req.body, error,
    });
    if (!result.success) return fail('Enter your name, a valid email and both password fields.');
    const { name, email, password, confirmation } = result.data;
    const missing = passwordRules.filter(rule => !rule.pattern.test(password));
    if (missing.length) return fail('Password requirements missing: ' + missing.map(rule => rule.label).join(', ') + '.');
    if (password !== confirmation) return fail('Passwords do not match. Re-enter both passwords.');
    const record = { name, email, passwordHash: await hash(password) };
    const id = initial ? db.setup(draft, record) : db.join(record, String(req.body.code ?? '').trim());
    if (!id) {
      if (initial) return res.redirect(303, '/login');
      return fail('Check the chapter code or sign in if you already have an account.');
    }
    auth.renew(req, res, id);
    res.redirect(303, '/');
  });
  app.post('/login', async (req, res) => {
    const parsed = email.safeParse(req.body.email);
    const row = parsed.success ? db.credentials(parsed.data) : undefined;
    const valid = await matches(String(req.body.password ?? ''), row?.password_hash as string | undefined);
    if (!valid || !row) return res.status(401).render('access', {
      page: 'login', values: req.body, error: 'Check your email and password and try again.',
    });
    auth.renew(req, res, Number(row.id));
    res.redirect(303, '/');
  });
  app.post('/logout', (req, res) => {
    auth.renew(req, res);
    res.redirect(303, '/');
  });

  const operator: RequestHandler = (_req, res, next) => {
    if (res.locals.user?.role !== 'operator') return res.sendStatus(403);
    next();
  };
  app.post('/chapters', operator, (req, res) => {
    const parsed = name.safeParse(req.body.chapter);
    if (!parsed.success || !db.addChapter(res.locals.user.id, parsed.data)) {
      return res.status(422).render('home', { chapters: db.chapters(), error: 'Choose a unique chapter name.' });
    }
    res.locals.session.notice = 'Chapter created.';
    res.redirect(303, '/');
  });
  app.post('/chapters/:id/rotate', operator, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || !db.rotate(res.locals.user.id, id)) return res.sendStatus(404);
    res.locals.session.notice = 'Join code replaced. The old code has expired.';
    res.redirect(303, '/');
  });
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    console.error('Request failed', error.code ?? error.name);
    res.status(error.status === 413 ? 413 : 500).send('Unable to process this request. Please try again.');
  };
  app.use(onError);
  return { app, close: db.close };
}
