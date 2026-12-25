import type { Express, RequestHandler } from 'express';
import type { openStore, User } from './store.ts';
import { hash,matches } from './auth.ts';
import { changedMessage,resetMessage,type Delivery } from './mail.ts';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';
import { customFields } from './fields.ts';

type Store=ReturnType<typeof openStore>;
export function mountMembership(app:Express,store:Store,rules:{pattern:RegExp}[],deliver?:Delivery) {
  const {db,transaction,invalidate}=store;
  const settings=()=>db.prepare('SELECT * FROM member_settings').get()!;
  const log=(user:User,id:number,action:string)=>db.prepare(
    'INSERT INTO audit(actor,chapter_id,target,action) VALUES(?,?,?,?)').run(user.id,user.chapter_id,id,action);
  const profile=(id:number)=>db.prepare(`SELECT a.id,a.name,a.email,a.role,a.chapter_id,c.name chapter,
    p.bio,p.status,p.reason,p.until_time,p.version,p.photo IS NOT NULL hasPhoto FROM accounts a JOIN chapters c ON c.id=a.chapter_id
    JOIN profiles p ON p.account=a.id WHERE a.id=?`).get(id);
  function access(user:User,id:number) {
    const person=profile(id);
    if(!person || person.status==='removed' || !user || (user.id!==id && (user.role==='member' ||
      (user.role==='chapter_officer' && user.chapter_id!==person.chapter_id)))) return;
    const own=user.id===id;
    const editable=own || user.role==='operator' || person.role==='member' ||
      (user.role==='org_officer' && person.role==='chapter_officer');
    return {person,own,editable:editable && user.status==='active' && person.status!=='removing'};
  }
  const guard:RequestHandler=(req,res,next)=>{
    const result=access(res.locals.user,Number(req.params.id));
    if(!result) return res.sendStatus(404);
    Object.assign(res.locals,result,{prefs:settings()});
    next();
  };
  app.get('/profiles/:id',guard,(_req,res)=>{
    const {person,user}=res.locals;
    const manager=['operator','org_officer'].includes(user.role);
    const eligible=['member','chapter_officer'].includes(person.role) && person.status==='active';
    const destinations=eligible && (manager || person.id===user.id)
      ? db.prepare('SELECT id,name FROM chapters WHERE id!=? ORDER BY name').all(person.chapter_id):[];
    const request=db.prepare('SELECT r.*,c.name FROM requests r JOIN chapters c ON c.id=r.destination WHERE account=?').get(person.id);
    const removal=db.prepare('SELECT deadline FROM removals WHERE account=?').get(person.id);
    res.render('profile',{manager,destinations,request,removal,notice:res.locals.session.notice});
    delete res.locals.session.notice;
  });
  app.get('/profiles/:id/photo',guard,(_req,res)=>{
    const {prefs,person}=res.locals;
    if(!prefs.photos || !person.hasPhoto) return res.sendStatus(404);
    const file=db.prepare('SELECT photo,mime FROM profiles WHERE account=?').get(person.id)!;
    res.type(String(file.mime)).send(Buffer.from(file.photo as Uint8Array));
  });
  app.post('/profiles/:id',guard,async(req,res)=>{
    const {user,person,session}=res.locals;
    if(!res.locals.editable) return res.sendStatus(403);
    const parsed=z.object({name:z.string().trim().min(1).max(100),bio:z.string().trim().max(1000).default(''),
      version:z.coerce.number().int()}).safeParse(req.body);
    if(!parsed.success) return res.sendStatus(422);
    const file=Array.isArray(req.files)?req.files.find(f=>f.fieldname==='photo'):undefined;
    const save=await customFields(db).prepare(req,'profile','p'+person.id,false,true);
    if(!save) return res.status(422).send('Check required profile fields or file formats.');
    const kind=file && await fileTypeFromBuffer(file.buffer).catch(()=>undefined);
    if(file && (!kind || !['jpg','png','webp'].includes(kind.ext)))
      return res.status(422).send('Choose a JPEG, PNG or WebP photo.');
    const {name,bio,version}=parsed.data;
    const ok=transaction(()=>{
      if(store.user(user.id)?.revision!==user.revision || !access(user,person.id)?.editable ||
         (file && !settings().photos)) return false;
      if(!db.prepare('UPDATE profiles SET bio=?,version=version+1 WHERE account=? AND version=?')
        .run(bio,person.id,version).changes) return false;
      db.prepare('UPDATE accounts SET name=? WHERE id=?').run(name,person.id);
      if(file || req.body.remove) db.prepare('UPDATE profiles SET photo=?,mime=? WHERE account=?')
        .run(file?.buffer??null,kind?.mime??null,person.id);
      log(user,person.id,'profile_edit');
      save('p'+person.id);
      return true;
    });
    if(!ok) return res.status(409).send('Profile or permissions changed. Reload before editing.');
    session.notice='Profile saved.';
    res.redirect(303,'/profiles/'+person.id);
  });
  app.post('/profiles/:id/reset',guard,(req,res)=>{
    const {user,person,editable,own,session}=res.locals;
    if(!editable || own || !deliver) return res.sendStatus(403);
    const code=store.emailCode(person.email);
    if(code) {
      log(user,person.id,'request_recovery');
      void deliver(person.email,resetMessage(code)).catch(()=>console.error('Recovery email delivery failed.'));
    }
    session.notice='Recovery requested. Recent requests may be rate limited.';
    res.redirect(303,'/profiles/'+person.id);
  });
  app.post('/profiles/:id/transfer',guard,(req,res)=>{
    const {user,person,session,org}=res.locals;
    const {action,code,keep,requested}=req.body;
    if(!['member','chapter_officer'].includes(person.role)||person.status!=='active') return res.sendStatus(403);
    const ok=transaction(()=>{
      const id=person.id;
      if(action==='request' && id===user.id){
        const chapter=db.prepare('SELECT id FROM chapters WHERE code=? AND id!=?').get(String(code).trim(),person.chapter_id);
        if(!chapter) return false;
        db.prepare('INSERT OR REPLACE INTO requests VALUES(?,?,?)').run(id,chapter.id,Date.now());
        log(user,id,'transfer_request');
        return true;
      }
      if(!['operator','org_officer'].includes(user.role) && !(id===user.id && action==='cancel')) return false;
      let destination=Number(req.body.destination);
      if(action!=='manual'){
        const request=db.prepare('SELECT destination FROM requests WHERE account=? AND requested=?').get(id,Number(requested));
        if(!request || !['cancel','approve'].includes(action)) return false;
        destination=Number(request.destination);
      }
      if(action!=='cancel'){
        if(!Number.isSafeInteger(destination)||destination===person.chapter_id ||
          !db.prepare('SELECT id FROM chapters WHERE id=?').get(destination)) return false;
        const day=new Intl.DateTimeFormat('sv-SE',{timeZone:org.zone}).format(new Date());
        const role=action==='manual' && keep==='on'?person.role:'member';
        db.prepare('INSERT INTO moves(account,source,destination,day) VALUES(?,?,?,?)').run(id,person.chapter_id,destination,day);
        db.prepare('UPDATE accounts SET chapter_id=?,role=? WHERE id=?').run(destination,role,id);
        invalidate(id);
      }
      db.prepare('DELETE FROM requests WHERE account=?').run(id);
      log(user,id,'transfer_'+action);
      return true;
    });
    if(!ok) return res.status(409).send('Check the destination code, permissions or latest request.');
    session.notice=action==='request'?'Transfer requested.':action==='cancel'?'Transfer cancelled.':'Transfer complete.';
    res.redirect(303,'/profiles/'+person.id);
  });
  app.post('/profiles/:id/removal',guard,(req,res)=>{
    const {user,person,session}=res.locals;
    if(user.role==='member'||person.role!=='member'||req.body.confirm!=='yes') return res.sendStatus(403);
    const id=person.id;
    const ok=transaction(()=>{
      if(req.body.action==='restore'){
        const saved=db.prepare('SELECT previous FROM removals WHERE account=? AND deadline>?').get(id,Date.now());
        if(!saved) return false;
        db.prepare('UPDATE profiles SET status=? WHERE account=?').run(saved.previous,id);
        db.prepare('DELETE FROM removals WHERE account=?').run(id);
      }else if(req.body.action==='remove' && person.status!=='removing'){
        db.prepare('INSERT INTO removals VALUES(?,?,?)').run(id,person.status,Date.now()+Number(settings().recovery_days)*86400000);
        db.prepare("UPDATE profiles SET status='removing' WHERE account=?").run(id);
        db.prepare('DELETE FROM requests WHERE account=?').run(id);
      }else return false;
      invalidate(id);
      log(user,id,req.body.action+'_member');
      return true;
    });
    if(!ok) return res.sendStatus(409);
    session.notice=req.body.action==='restore'?'Membership restored.':'Removal scheduled. Sign-in blocked.';
    res.redirect(303,'/profiles/'+id);
  });
  app.post('/membership/status',(req,res)=>{
    const {user,session}=res.locals;
    if(!user || user.role==='member') return res.sendStatus(403);
    const {status,reason='',until,confirm}=req.body;
    const ids=[...new Set([req.body.ids].flat().map(Number))];
    const expiry=until?Date.parse(until+'T00:00:00Z'):null;
    if(confirm!=='yes'||!ids.every(Number.isSafeInteger)||!['active','inactive','alumni','suspended'].includes(status)
      || typeof reason!=='string'||reason.length>500 || (status==='suspended' &&
      (!reason.trim() || (expiry!==null && !(expiry>Date.now()))))) return res.status(422).send('Select members and confirm. Suspension requires a reason and any expiry must be in the future.');
    const ok=transaction(()=>{
      if(ids.some(id=>store.user(id)?.role!=='member'||!access(user,id)?.editable)) return false;
      for(const id of ids){
        db.prepare('UPDATE profiles SET status=?,reason=?,until_time=?,version=version+1 WHERE account=?')
          .run(status,reason.trim(),status==='suspended'?expiry:null,id);
        invalidate(id);
        log(user,id,'status_'+status);
      }
      return true;
    });
    if(!ok) return res.sendStatus(403);
    session.notice='Membership updated for '+ids.length+'.';
    res.redirect(303,'/members');
  });
  app.post('/member-settings',(req,res)=>{
    const {user,session}=res.locals;
    if(user?.role!=='operator') return res.sendStatus(403);
    const prefix=z.string().trim().regex(/^[A-Za-z0-9]{1,12}$/).safeParse(req.body.prefix);
    const days=Number(req.body.days??settings().recovery_days);
    if(!prefix.success || !Number.isInteger(days)|| days<1 || days>365) return res.sendStatus(422);
    transaction(()=>{
      db.prepare('UPDATE member_settings SET prefix=?,photos=?,recovery_days=?').run(prefix.data,Number(req.body.photos==='on'),days);
      log(user,user.id,'member_settings');
    });
    session.notice='Member settings saved.';
    res.redirect(303,'/profiles/'+user.id);
  });
  app.post('/account',async(req,res)=>{
    const {user}=res.locals;
    if(!user) return res.sendStatus(403);
    const parsed=z.object({email:z.string().trim().toLowerCase().max(254).pipe(z.email()),
      current:z.string(),password:z.string().default(''),confirmation:z.string().default('')}).safeParse(req.body);
    if(!parsed.success) return res.sendStatus(422);
    const {email,current,password,confirmation}=parsed.data;
    const old=profile(user.id)!;
    if(password!==confirmation || (password && rules.some(rule=>!rule.pattern.test(password))))
      return res.status(422).send('Check the password requirements and confirmation.');
    if(!await matches(current,store.confirm(user))) return res.status(403).send('Check your current password.');
    const secret=password?await hash(password):null;
    const ok=transaction(()=>{
      if(store.user(user.id)?.revision!==user.revision || (email!==old.email && store.credentials(email))) return false;
      db.prepare('UPDATE accounts SET email=?,password_hash=coalesce(?,password_hash) WHERE id=?').run(email,secret,user.id);
      invalidate(user.id);
      log(user,user.id,'account_change');
      return true;
    });
    if(!ok) return res.status(409).send('Account changed or address unavailable.');
    if(deliver && secret) void deliver(String(old.email),changedMessage).catch(()=>console.error('Notification failed.'));
    res.redirect(303,'/login');
  });
}
