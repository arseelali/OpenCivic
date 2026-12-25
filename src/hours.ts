import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import { reviews, mountReview } from './review.ts';
import type { Express } from 'express';
import { z } from 'zod';
import { customFields } from './fields.ts';
import type { User } from './store.ts';

const short = z.string().trim().max(150).default('');
const fields = z.object({
  activity: short, date: short, category: short, supervisor: short, location: short,
  description: z.string().trim().max(1500).default(''),
  mode: z.enum(['duration','clock']).default('duration'),
  hours: short, minutes: short, start: short, end: short,
});
type Fields = z.infer<typeof fields>;

export function duration(data: Fields) {
  if (data.mode === 'duration') {
    if (!/^\d{0,2}$/.test(data.hours) || !/^[0-5]?\d?$/.test(data.minutes)) return null;
    const total = Number(data.hours)*60 + Number(data.minutes);
    return total > 0 && total <= 1440 ? total : null;
  }
  if (![data.start,data.end].every(time => z.iso.time({precision:-1}).safeParse(time).success)) return null;
  const minute = (time:string) => Number(time.slice(0,2))*60 + Number(time.slice(3));
  const total = minute(data.end)-minute(data.start);
  return total > 0 ? total : null;
}

export function hoursStore(db: DatabaseSync, transaction: <T>(op: () => T) => T) {
  const find = (id:string, member:number) => db.prepare("SELECT * FROM hours WHERE id=? AND member=? AND status!='deleted'").get(id,member);
  return {
    find,
    custom:customFields(db),
    remove(id:string, member:number, revision:number) {
      return transaction(()=>{
        const row=find(id,member);
        if (!row) return 404;
        if (row.revision!==revision || !['pending','draft'].includes(String(row.status))) return 409;
        // Reserve the UUID against stale autosaves. Keep committed review history for audit.
        db.prepare('DELETE FROM evidence WHERE entry=?').run(id);
        db.prepare('DELETE FROM answers WHERE subject=?').run(id);
        db.prepare('DELETE FROM private_notes WHERE entry=?').run(id);
        db.prepare(`UPDATE hours SET status='deleted', minutes=NULL, activity='', service_date='',
          details='{}', revision=revision+1, updated=? WHERE id=?`).run(Date.now(),id);
        db.prepare('INSERT INTO audit(actor,action,chapter_id) VALUES(?,?,?)')
          .run(member,'delete_'+row.status,row.chapter);
        return 200;
      });
    },
    review:reviews(db,transaction),
    configure(actor:User,files:number,mb:number,required:boolean,self:boolean,daily:number,deadline:number) {
      transaction(()=>{
        db.prepare('UPDATE hour_policy SET files=?,mb=?,required=?,self_approve=?,daily=?,deadline=?')
          .run(files,mb,Number(required),Number(self),daily,deadline);
        db.prepare('INSERT INTO audit(actor,action,chapter_id) VALUES(?,?,?)')
          .run(actor.id,'hour_policy',actor.chapter_id);
      });
    },
    policy: () => db.prepare('SELECT * FROM hour_policy').get() as Record<string,number>,
    files: (id:string) => db.prepare('SELECT id,filename FROM evidence WHERE entry=?').all(id),
    download(id:string, user:User) {
      return db.prepare(`SELECT filename,content FROM evidence e JOIN hours h ON e.entry=h.id
        WHERE e.id=? AND (h.member=? OR (h.status!='draft' AND
          (? IN ('operator','org_officer') OR (?='chapter_officer' AND h.chapter=?))))`)
        .get(id,user.id,user.role,user.role,user.chapter_id);
    },
    categories: () => db.prepare('SELECT name FROM categories ORDER BY name').all().map(r=>String(r.name)),
    addCategory: (name:string) => db.prepare('INSERT OR IGNORE INTO categories VALUES(?)').run(name).changes,
    save(user:User, id:string, revision:number, status:string, data:Fields, uploads:Express.Multer.File[],saveFields?:(key:string)=>void) {
      return transaction(() => {
        const old = find(id,user.id);
        if(db.prepare('SELECT revision FROM accounts WHERE id=?').get(user.id)?.revision!==user.revision) return false;
        if (old ? old.revision !== revision || !['draft','pending','correction'].includes(String(old.status))
          : revision !== 0 || db.prepare('SELECT id FROM hours WHERE id=?').get(id)) return false;
        if (old && old.status !== 'draft' && status === 'draft') return false;
        if (status === 'withdrawn' && old?.status !== 'pending') return false;
        const details = status === 'withdrawn' ? String(old!.details) : JSON.stringify(data);
        const saved = JSON.parse(details);
        const now = Date.now();
        const chapter=db.prepare('SELECT source FROM moves WHERE account=? AND day>? ORDER BY id LIMIT 1')
          .get(user.id,saved.date)?.source ?? user.chapter_id;
        if(old && old.status!=='draft' && saved.date!==old.service_date && chapter!==old.chapter) return false;
        db.prepare(`INSERT INTO hours VALUES(?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET status=excluded.status, minutes=excluded.minutes,
          chapter=CASE WHEN hours.status='draft' THEN excluded.chapter ELSE hours.chapter END,
          activity=excluded.activity, service_date=excluded.service_date, details=excluded.details,
          revision=excluded.revision, updated=excluded.updated`)
          .run(id,user.id,chapter,status,duration(saved),saved.activity,saved.date,details,revision+1,now);
        saveFields?.(id);
        for(const file of uploads) db.prepare('INSERT INTO evidence VALUES(?,?,?,?)')
          .run(randomUUID(),id,file.originalname,file.buffer);
        if (status !== 'draft') db.prepare('INSERT INTO hour_history VALUES(?,?,?,?,?,?)')
          .run(id,revision+1,user.id,status,details,now);
        return true;
      });
    },
  };
}

export function mountHours(app:Express, store:ReturnType<typeof hoursStore>) {
  app.use('/records/:id',(req,res,next)=>{
    res.locals.files = res.locals.user && store.review.get(req.params.id,res.locals.user) ? store.files(req.params.id) : [];
    next();
  });
  mountReview(app,store.review);
  app.post('/hour-policy',(req,res)=>{
    const {user,session}=res.locals;
    if(user?.role!=='operator') return res.sendStatus(403);
    const input=z.object({
      files:z.coerce.number().int().min(1).max(10), mb:z.coerce.number().int().min(1).max(25),
      daily:z.coerce.number().int().min(0).max(1440), deadline:z.coerce.number().int().min(0).max(3650),
    }).safeParse(req.body);
    if(!input.success || input.data.files*input.data.mb>100) {
      session.notice='Check the limits. Files × MB must be 100 or less.';
    } else {
      const {files,mb,daily,deadline}=input.data;
      store.configure(user,files,mb,req.body.required==='on',req.body.self==='on',daily,deadline);
      session.notice='Volunteer hour rules saved.';
    }
    res.redirect(303,'/settings');
  });
  app.get('/evidence/:id',(req,res)=>{
    const file = res.locals.user && store.download(req.params.id,res.locals.user);
    if (!file) return res.sendStatus(404);
    if(req.query.preview==='1' && /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(file.filename)) {
      return res.type(file.filename.split('.').pop()).send(Buffer.from(file.content));
    }
    res.attachment(file.filename).type('application/octet-stream').send(Buffer.from(file.content));
  });
  app.post('/categories',(req,res)=>{
    if (res.locals.user?.role !== 'operator') return res.sendStatus(403);
    const name = z.string().trim().min(1).max(70).safeParse(req.body.category);
    res.locals.session.notice = name.success && store.addCategory(name.data)
      ? 'Category added.' : 'Choose a unique category name.';
    res.redirect(303,'/settings');
  });
  app.get('/hours/new',(_req,res)=>{
    if (!res.locals.user) return res.redirect('/login');
    res.redirect('/hours/'+randomUUID()+'?new=1');
  });
  app.post('/hours/:id/delete',(req,res)=>{
    const {user,session}=res.locals;
    if (!user) return res.sendStatus(403);
    const result=store.remove(req.params.id,user.id,Number(req.body.revision));
    if(result===404) return res.sendStatus(404);
    if(result===409) return res.status(409).render('conflict',{back:'/hours',label:'My hours'});
    session.notice='Entry deleted.';
    res.redirect(303,'/hours');
  });
  app.route('/hours/:id').all(async (req,res)=>{
    const {user,org,session} = res.locals;
    if (!user) return res.sendStatus(403);
    const id = String(req.params.id);
    if (!z.uuid().safeParse(id)) return res.sendStatus(404);
    const old = store.find(id,user.id);
    const today = new Intl.DateTimeFormat('sv-SE',{timeZone:org.zone}).format(new Date());
    const categories = store.categories();
    const status = old?.status ?? 'draft';
    const render = (data:Fields,error='') => res.status(error ? 422 : 200).render('entry',{
      data,error,id,status,today,categories,files:old ? store.files(id) : [],revision:old?.revision ?? 0,
    });
    if (req.method === 'GET') {
      if (!old && req.query.new !== '1') return res.sendStatus(404);
      return render(old ? JSON.parse(String(old.details)) : fields.parse({date:today}));
    }
    if (req.method !== 'POST') return res.sendStatus(405);
    const {action} = req.body;
    const parsed = fields.safeParse(req.body);
    if (res.locals.uploadFailed) return render(parsed.success?parsed.data:fields.parse({}),'Upload failed. Check the limits and reselect your files.');
    if (!parsed.success || !['draft','auto','submit','withdraw'].includes(action)) return res.sendStatus(400);
    const data = parsed.data;
    const uploads = Array.isArray(req.files) && ['draft','submit'].includes(action) ? req.files.filter(f=>f.fieldname==='proof') : [];
    const saveFields=action==='withdraw'?undefined:await store.custom.prepare(req,'hour',old?id:'',false,action==='submit');
    if(saveFields===null) return render(data,'Check custom fields and reselect any files.');
    const policy = store.policy();
    const count = (old ? store.files(id).length : 0) + uploads.length;
    if (uploads.length && count>policy.files) return render(data,'Check the file size and count limits. Reselect your files.');
    if (action==='submit' && policy.required && !count) return render(data,'Attach supporting evidence.');
    for (const file of uploads) {
      const kind = await fileTypeFromBuffer(file.buffer).catch(()=>null);
      const ext = file.originalname.split('.').pop()?.toLowerCase().replace(/^jpeg$/,'jpg');
      if (!kind || kind.ext!==ext || !['pdf','docx','png','jpg','gif','webp','avif','heic','tif','bmp'].includes(kind.ext))
        return render(data,'Unsupported file or mismatched extension. Reselect your files.');
    }
    const revision = Number(req.body.revision);
    if ((old?.revision ?? 0) !== revision) return res.status(409).send('Entry changed. Check My hours before retrying.');
    if (action === 'submit') {
      if (!data.activity || !data.description) return render(data,'Enter an activity and description.');
      if (!z.iso.date().safeParse(data.date) || data.date > today) return render(data,'Choose today or an earlier service date.');
      if (policy.deadline && (!old || status==='draft' || old.service_date!==data.date)
          && Date.parse(today)-Date.parse(data.date)>policy.deadline*86400000)
        return render(data,'The submission deadline has passed for this date. Check your service date.');
      if (!duration(data)) return render(data,'Enter a positive duration up to 24 hours or choose a later end time. Split overnight shifts at midnight.');
      if (data.category && !categories.includes(data.category)) return render(data,'Choose a listed category.');
    }
    const next = action === 'submit' ? 'pending' : action === 'withdraw' ? 'withdrawn' : 'draft';
    if (!store.save(user,id,revision,next,data,uploads,saveFields)) return res.sendStatus(409);
    if (action === 'auto') return res.json({revision:revision+1});
    session.notice = next === 'draft' ? 'Private draft saved.' : next === 'pending'
      ? 'Submitted for review. Your approved total will update after approval.' : 'Submission withdrawn.';
    if(next==='pending') session.notice += ' '+store.review.warnings(store.find(id,user.id)!).join(' ');
    res.redirect(303,'/hours');
  });
}
