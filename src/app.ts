import express, { type RequestHandler, type ErrorRequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { hash, matches, sessions } from './auth.ts';
import { openStore } from './store.ts';
import multer from 'multer';
import { mountHours } from './hours.ts';
import { mountMembership } from './membership.ts';
import { mountImports } from './imports.ts';
import { mountFields,customFields } from './fields.ts';
import { icon, serviceDate, durationLabel } from './ui.ts';
import { changedMessage, resetMessage, type Delivery } from './mail.ts';

const name = z.string().trim().min(1).max(100);
const email = z.string().trim().max(254).pipe(z.email()).transform(s => s.toLowerCase());
// The template passes these same patterns to the live checklist.
const passwordRules = [
  { label: '8–256 characters', pattern: /^.{8,256}$/u },
  { label: 'One uppercase letter', pattern: /\p{Lu}/u },
  { label: 'One lowercase letter', pattern: /\p{Ll}/u },
  { label: 'One number', pattern: /\p{Nd}/u },
];
const account = z.object({ name, email, password: z.string(), confirmation: z.string().optional() });
const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')];
const setup = z.object({ organization: name, chapter: name, zone: z.enum(zones) });

export function createApp(directory: string, secure = false, deliver?: Delivery) {
  const db = openStore(directory);
  const auth = sessions(secure);
  const app = express();
  app.set('view engine', 'ejs');
  Object.assign(app.locals,{icon,serviceDate,durationLabel});
  app.use(helmet({ strictTransportSecurity: secure, contentSecurityPolicy: {
    directives: { 'upgrade-insecure-requests': secure ? [] : null, 'form-action': ["'self'"] },
  }}));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/assets', express.static('public'));
  for (const family of ['dm-sans','newsreader']) {
    app.get('/fonts/'+family+'.woff2', (_req,res) =>
      res.sendFile(family+'-latin-wght-normal.woff2',{root:'node_modules/@fontsource-variable/'+family+'/files'}));
  }
  app.use(express.urlencoded({ extended: false, limit: '12kb' }));
  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-8' });
  app.post(['/setup', '/setup/operator', '/login', '/join', '/reset', '/forgot', '/transfer'], limit);

  app.post('/imports',(req,res,next)=>{
    const session=auth.lookup(req);
    const actor=session?.userId && db.user(session.userId);
    if(!actor || actor.role!=='operator' || actor.revision!==session?.revision) return res.sendStatus(403);
    multer({limits:{files:1,fileSize:2_000_000,fields:8}}).single('sheet')(req,res,error=>
      error?res.status(422).send('Upload one file up to 2 MB.'):next());
  });
  app.post(['/profiles/:id','/join','/answers/:subject'], (req,res,next)=>{
    if (!req.is('multipart/form-data')) return next();
    const session=auth.lookup(req);
    if (!session || (!session.userId && req.path!=='/join')) return res.sendStatus(403);
    multer({limits:{files:10,fileSize:5_000_000,fields:100,fieldSize:12000}})
      .any()(req,res,error=>error?res.status(422).send('Check your files. Maximum size is 5 MB each.'):next());
  });
  app.post('/hours/:id', (req,res,next)=>{
    if (!req.is('multipart/form-data')) return next();
    if (!auth.lookup(req)?.userId) return res.sendStatus(403);
    const {files,mb} = db.hours.policy();
    multer({limits:{files,fileSize:mb*1000000,fields:35,fieldSize:12000}})
      .any()(req,res,error=>{
        if (error) res.locals.uploadFailed=true;
        next();
      });
  });
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const existing = auth.lookup(req);
    if (req.method === 'POST' && (!existing || existing.csrf !== req.body?.csrf)) {
      return res.status(403).send('This form expired. Reload the page and try again.');
    }
    const session = existing ?? auth.renew(req, res);
    db.db.prepare("UPDATE profiles SET status='active',until_time=NULL,reason='' WHERE status='suspended' AND until_time<=?").run(Date.now());
    const user = session.userId ? db.user(session.userId) : undefined;
    if(user && user.status!=='active' && user.revision===session.revision) {
      user.role='member';
      if(!['inactive','alumni'].includes(user.status) ||
        (req.method==='POST' && !['/logout','/account'].includes(req.path)) ||
        req.path.startsWith('/hours/')) return res.sendStatus(403);
    }
    res.locals = { session, csrf: session.csrf, org: db.organization(),
      user: user?.revision === session.revision ? user : undefined,
      mailEnabled: Boolean(deliver), roster: [],
      roles: {operator:'Server operator',org_officer:'Organization officer',chapter_officer:'Chapter officer',member:'Member'},
      uploadFailed:res.locals.uploadFailed, policy:db.hours.policy(),
      current: req.path, zones, passwordRules, values: {}, error: '', chapters: [], notice: '',updates:[] };
    next();
  });

  app.post(['/account','/profiles/:id/reset'],limit);
  mountFields(app,db);
  mountImports(app,db);
  mountMembership(app,db,passwordRules,deliver);
  mountHours(app,db.hours);
  app.get(['/', '/hours'], (_req, res) => {
    const { org, user, session } = res.locals;
    if (!org || !user) return res.redirect(org ? '/login' : '/setup');
    res.render(_req.path === '/' ? 'home' : 'hours', {
      ledger: db.personalHours(user.id),
      waiting: _req.path==='/' ? db.hours.review.queue(user).length : 0,
      updates: db.hours.review.notices(user),
      chapters: db.chapters(user),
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

  app.use(['/login', '/join', '/forgot', '/reset'], (_req, res, next) => {
    if (!res.locals.org || res.locals.user) return res.redirect(303, '/');
    next();
  });
  for (const page of ['login', 'join', 'forgot', 'reset']) {
    app.get('/' + page, (_req, res) => {
      res.render('access', { page, notice: res.locals.session.notice,
        values: page === 'reset' ? {email: res.locals.session.resetEmail} : {} });
      delete res.locals.session.notice;
    });
  }
  app.post('/forgot', (req, res) => {
    const parsed = email.safeParse(req.body.email);
    res.locals.session.resetEmail = parsed.data;
    if (deliver && parsed.success) {
      const code = db.emailCode(parsed.data);
      if (code) void deliver(parsed.data, resetMessage(code)).catch(() => console.error('Recovery email delivery failed.'));
    }
    res.locals.session.notice = 'If the address is registered and email is configured, a code is on its way.';
    res.redirect(303, '/reset');
  });
  app.post(['/setup/operator', '/join', '/reset'], async (req, res) => {
    const initial = req.path === '/setup/operator';
    const resetting = req.path === '/reset';
    const draft = res.locals.session.setup;
    if (initial && !draft) return res.redirect(303, '/setup');
    const fail = (error: string) => res.status(422).render('access', {
      page: resetting ? 'reset' : initial ? 'operator' : 'join', values: req.body, error,
    });
    const { password, confirmation } = req.body;
    if (typeof password !== 'string') return fail('Enter a password.');
    const missing = passwordRules.filter(rule => !rule.pattern.test(password));
    if (missing.length) return fail('Password requirements missing: ' + missing.map(rule => rule.label).join(', ') + '.');
    if (password !== confirmation) return fail('Passwords do not match. Re-enter both passwords.');
    if (resetting) {
      const code = String(req.body.code ?? '').trim();
      const address = email.safeParse(req.body.email).data;
      if (code.length === 6 && !address) return fail('Enter the personal email that received your code.');
      const recipient = db.reset(code, await hash(password), address);
      if (!recipient) return fail('Invalid or expired code. Check your details or request a new code.');
      delete res.locals.session.resetEmail;
      if (deliver) void deliver(recipient, changedMessage).catch(() => console.error('Password change notification failed.'));
      res.locals.session.notice = 'Password changed. Sign in with your new password.';
      return res.redirect(303, '/login');
    }
    const result = account.safeParse(req.body);
    if (!result.success) return fail('Enter your name, a valid email and both password fields.');
    const record = { name: result.data.name, email: result.data.email, passwordHash: await hash(password) };
    const save=initial?undefined:await customFields(db.db).prepare(req,'profile','',false,true);
    if(!initial && !save) return fail('Check custom fields and reselect any files.');
    const id = initial ? db.setup(draft, record) : db.join(record, String(req.body.code ?? '').trim(),save??undefined);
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
    const current=db.user(Number(row.id));
    if(!current || current.revision!==row.revision || !['active','inactive','alumni'].includes(current.status))
      return res.status(403).render('access',{page:'login',values:req.body,error:'Account unavailable. Contact an officer.'});
    auth.renew(req, res, Number(row.id), Number(row.revision));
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
      return res.status(422).render('home', { ledger: db.personalHours(res.locals.user.id),
        waiting: db.hours.review.queue(res.locals.user).length, updates: db.hours.review.notices(res.locals.user),
        chapters: db.chapters(res.locals.user), error: 'Choose a unique chapter name.' });
    }
    res.locals.session.notice = 'Chapter created.';
    res.redirect(303, '/');
  });
  const officer: RequestHandler = (_req, res, next) => {
    if (!res.locals.user || res.locals.user.role === 'member') return res.sendStatus(403);
    next();
  };
  app.get('/members', officer, (_req, res) => {
    res.render('members', { roster: db.roster(res.locals.user), notice: res.locals.session.notice });
    delete res.locals.session.notice;
  });
  app.post('/roles', officer, (req, res) => {
    const role = z.enum(['org_officer','chapter_officer','member']).safeParse(req.body.role);
    const id = Number(req.body.id);
    if (!role.success || !Number.isSafeInteger(id) || !db.assign(res.locals.user,id,role.data)) return res.sendStatus(403);
    res.locals.session.notice = 'Role updated. The member must sign in again.';
    res.redirect(303, '/members');
  });
  app.get('/settings', operator, (_req, res) => {
      res.render('settings', { categories: db.hours.categories(), roster: db.roster(res.locals.user), notice: res.locals.session.notice });
    delete res.locals.session.notice;
  });
  app.post('/settings', operator, (req, res) => {
    const input = setup.pick({ organization:true, zone:true }).safeParse(req.body);
    if (!input.success) return res.status(422).render('settings', {
      categories: db.hours.categories(), roster: db.roster(res.locals.user), error:'Enter a valid name and time zone.',
    });
    db.settings(res.locals.user, input.data.organization, input.data.zone);
    res.locals.session.notice = 'Organization settings saved.';
    res.redirect(303, '/settings');
  });
  app.post('/transfer', operator, async (req, res) => {
    const { user } = res.locals;
    const id = Number(req.body.id);
    if (!Number.isSafeInteger(id) || !await matches(String(req.body.password), db.confirm(user)) ||
        !db.assign(user,id,'operator')) {
      res.locals.session.notice = 'Transfer failed. Check your password and selected officer.';
      return res.redirect(303, '/settings');
    }
    auth.renew(req,res).notice = 'Operator transferred. Both accounts must sign in again.';
    res.redirect(303, '/login');
  });
  app.post('/chapters/:id/rotate', officer, (req, res) => {
    const id = Number(req.params.id);
    const actor = res.locals.user;
    if (actor.role === 'chapter_officer' && id !== actor.chapter_id) return res.sendStatus(403);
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
