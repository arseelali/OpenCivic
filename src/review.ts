import type { DatabaseSync } from 'node:sqlite';
import type { Express } from 'express';
import type { User } from './store.ts';
import { z } from 'zod';

const decision = z.object({
  action:z.enum(['approve','reject','correct','adjust','note','revoke','appeal','escalate']),
  revision:z.coerce.number().int(), reason:z.string().trim().max(1500).default(''),
  minutes:z.coerce.number().int().min(1).max(1440).optional(),
});

export function reviews(db:DatabaseSync, transaction:<T>(op:()=>T)=>T) {
  const base = `SELECT h.*,a.name AS member_name,c.name AS chapter_name FROM hours h
    JOIN accounts a ON h.member=a.id JOIN chapters c ON h.chapter=c.id`;
  function allowed(user:User, row:Record<string,unknown>) {
    return user.role!=='member' && row.status!=='draft' &&
      (user.role!=='chapter_officer'||user.chapter_id===row.chapter);
  }
  function get(id:string,user:User) {
    const row = db.prepare(base+" WHERE h.id=? AND h.status!='deleted'").get(id);
    return row && (row.member===user.id || allowed(user,row)) ? row : undefined;
  }
  return {
    get,
    warnings(row:Record<string,unknown>) {
      const peers=db.prepare(`SELECT activity,minutes,details FROM hours WHERE member=? AND service_date=?
        AND id!=? AND status IN ('pending','approved')`).all(Number(row.member),String(row.service_date),String(row.id));
      const daily=Number(db.prepare('SELECT daily FROM hour_policy').get()!.daily);
      const total=peers.reduce((sum,r)=>sum+Number(r.minutes),Number(row.minutes));
      const messages=[];
      if(daily && total>daily) messages.push('Daily limit exceeded by '+(total-daily)+' min.');
      const data=JSON.parse(String(row.details));
      if(peers.some(peer=>{
        const other=JSON.parse(String(peer.details));
        return (other.mode==='clock' && data.mode==='clock' && other.start<data.end && data.start<other.end)
          || (peer.minutes===row.minutes && String(peer.activity).toLowerCase()===String(row.activity).toLowerCase());
      })) messages.push('Possible duplicate or overlapping time. Check the other entries for this date.');
      return messages;
    },
    notices(user:User) {
      return db.prepare(`SELECT h.entry,h.updated,h.status,h.details,d.reason FROM hour_history h
        JOIN hours e ON e.id=h.entry JOIN decisions d ON d.entry=h.entry AND d.revision=h.revision
        WHERE e.member=? AND e.status!='deleted' AND d.action IN ('approve','reject','correct','revoke','adjust')
        ORDER BY h.updated DESC, h.revision DESC`).all(user.id);
    },
    report(user:User, scope:boolean) {
      const rows=db.prepare(base+(scope
        ? " WHERE h.status NOT IN ('draft','deleted') AND (?!='chapter_officer' OR h.chapter=?)"
        : " WHERE h.member=? AND h.status NOT IN ('draft','deleted')")+' ORDER BY h.service_date DESC')
        .all(...(scope?[user.role,user.chapter_id]:[user.id]));
      const lines=[['Member','Chapter','Date','Activity','Status','Minutes','Approved minutes']];
      for(const row of rows) lines.push([row.member_name,row.chapter_name,row.service_date,row.activity,
        row.status,row.minutes,row.status==='approved'?row.minutes:0].map(String));
      if(scope) for(const row of db.prepare(`SELECT c.name,t.day,t.minutes FROM anonymous_hours t
        JOIN chapters c ON c.id=t.chapter WHERE ?!='chapter_officer' OR chapter=?`).all(user.role,user.chapter_id))
        lines.push(['Former members',String(row.name),String(row.day),'Historical total','approved',String(row.minutes),String(row.minutes)]);
      return lines.map(line=>line.map(value=>{
        const safe=/^[\s]*[=+@-]/.test(value) ? "'"+value : value;
        return '"'+safe.replaceAll('"','""')+'"';
      }).join(',')).join('\r\n');
    },
    queue(user:User) {
      if(user.role==='member') return [];
      return db.prepare(base+` WHERE (h.status='pending' OR
        (h.status='appealed' AND ? IN ('operator','org_officer')) OR
        (h.status='escalated' AND ?='operator')) AND (?!='chapter_officer' OR h.chapter=?)
        ORDER BY h.updated`).all(user.role,user.role,user.role,user.chapter_id);
    },
    completed(user:User) {
      return db.prepare(base+` WHERE h.status IN ('approved','rejected','revoked')
        AND (?!='chapter_officer' OR h.chapter=?) ORDER BY h.updated DESC`).all(user.role,user.chapter_id);
    },
    notes:(id:string)=>db.prepare(`SELECT n.rowid AS id,n.*,a.name FROM private_notes n JOIN accounts a
      ON n.actor=a.id WHERE entry=? ORDER BY n.updated DESC`).all(id),
    changeNote(id:string,user:User,input:unknown) {
      return transaction(()=>{
        const row=get(id,user);
        if(!row || row.member===user.id || !allowed(user,row)) return 403;
        const parsed=z.object({
          action:z.enum(['edit','delete']), note:z.coerce.number().int().positive(),
          updated:z.coerce.number().int().positive(), body:z.string().trim().max(1500).optional(),
        }).safeParse(input);
        if(!parsed.success) return 422;
        const {action,note,updated,body}=parsed.data;
        if(action==='edit' && !body) return 422;
        const where=' WHERE entry=? AND actor=? AND rowid=? AND updated=?';
        const keys=[id,user.id,note,updated];
        const result=action==='edit'
          ? db.prepare('UPDATE private_notes SET body=?, updated=?'+where).run(body!,Math.max(Date.now(),updated+1),...keys)
          : db.prepare('DELETE FROM private_notes'+where).run(...keys);
        return result.changes ? 200 : 409;
      });
    },
    history:(id:string)=>db.prepare(`SELECT h.*,a.name,d.action,d.reason,d.before_minutes,d.after_minutes
      FROM hour_history h JOIN accounts a ON h.actor=a.id LEFT JOIN decisions d
      ON d.entry=h.entry AND d.revision=h.revision WHERE h.entry=? ORDER BY h.revision DESC`).all(id),
    decide(id:string,user:User,input:unknown) {
      return transaction(()=>{
        const row=get(id,user);
        if(!row) return 403;
        const parsed=decision.safeParse(input);
        if(!parsed.success) return 422;
        const {action,reason,minutes,revision}=parsed.data;
        const owner=row.member===user.id;
        if(action==='appeal' ? !owner : !allowed(user,row)) return 403;
        if(row.revision!==revision) return 409;
        if(action!=='approve' && !reason) return 422;
        const now=Date.now();
        if(action==='note') {
          if(row.member===user.id) return 403;
          db.prepare('INSERT INTO private_notes VALUES(?,?,?,?)').run(id,user.id,reason,now);
          return 200;
        }
        if(action==='appeal') {
          if(row.status!=='rejected' && row.status!=='revoked') return 409;
        } else if(action==='revoke') {
          if(row.status!=='approved') return 409;
        } else if(row.status==='appealed'||row.status==='escalated') {
          if(user.role!=='operator' && (row.status==='escalated'||user.role!=='org_officer')) return 403;
          if(!['approve','reject','escalate'].includes(action)) return 409;
          if(action==='escalate' && user.role!=='org_officer') return 403;
        } else if(row.status!=='pending'||action==='escalate') return 409;
        if(action!=='appeal' && owner && !db.prepare('SELECT self_approve FROM hour_policy').get()!.self_approve) return 403;
        const data=JSON.parse(String(row.details));
        const repeat = action==='appeal' && db.prepare("SELECT 1 FROM decisions WHERE entry=? AND action='appeal'").get(id);
        const status={approve:'approved',reject:'rejected',correct:'correction',adjust:'pending',
          revoke:'revoked',escalate:'escalated',appeal:repeat?'escalated':'appealed'}[action];
        if(action==='adjust') {
          if(!minutes || minutes===row.minutes) return 422;
          Object.assign(data,{mode:'duration',start:'',end:'',hours:String(Math.floor(minutes/60)),minutes:String(minutes%60)});
        }
        const total=action==='adjust'?minutes!:Number(row.minutes);
        const details=JSON.stringify(data);
        db.prepare('UPDATE hours SET status=?,minutes=?,details=?,revision=?,updated=? WHERE id=?')
          .run(status,total,details,revision+1,now,id);
        db.prepare('INSERT INTO hour_history VALUES(?,?,?,?,?,?)').run(id,revision+1,user.id,status,details,now);
        db.prepare('INSERT INTO decisions VALUES(?,?,?,?,?,?)').run(id,revision+1,action,reason,row.minutes,total);
        return 200;
      });
    },
  };
}

export function mountReview(app:Express, review:ReturnType<typeof reviews>) {
  app.get(['/hours.csv','/review.csv'],(req,res)=>{
    const {user}=res.locals;
    const scope=req.path==='/review.csv';
    if(!user || (scope && user.role==='member')) return res.sendStatus(403);
    res.attachment(scope?'review.csv':'my-hours.csv').send(review.report(user,scope));
  });
  app.get('/review',(_req,res)=>{
    const {user}=res.locals;
    if(!user || user.role==='member') return res.sendStatus(403);
    const filter=String(_req.query.q ?? '').trim().toLowerCase();
    const matches=(row:Record<string,unknown>)=>[row.activity,row.service_date,row.member_name,row.chapter_name,row.status]
      .some(value=>String(value).toLowerCase().includes(filter));
    res.render('review',{filter,rows:review.queue(user).filter(matches).map(row=>({...row,warnings:review.warnings(row)})),
      completed:review.completed(user).filter(matches)});
  });
  app.get('/records/:id',(req,res)=>{
    const {user,session}=res.locals;
    const row=user && review.get(req.params.id,user);
    if(!row) return res.sendStatus(404);
    const id=req.params.id;
    const officer=user.role!=='member' && row.status!=='draft';
    const privateAccess=officer && row.member!==user.id;
    const filter=officer && typeof req.query.review==='string' ? req.query.review : null;
    res.render('record',{row,filter,data:JSON.parse(row.details),officer,privateAccess,warnings:review.warnings(row),
      history:review.history(id),notes:privateAccess?review.notes(id):[],notice:session.notice});
    delete session.notice;
  });
  app.post('/records/:id/notes',(req,res)=>{
    const {user,session}=res.locals;
    if(!user) return res.sendStatus(403);
    const result=review.changeNote(req.params.id,user,req.body);
    if(result===409) return res.status(409).render('conflict',{back:'/records/'+req.params.id,label:'Reload entry'});
    if(result!==200) return res.sendStatus(result);
    session.notice=req.body.action==='edit'?'Private note updated.':'Private note deleted.';
    res.redirect(303,'/records/'+req.params.id+reviewQuery(req.query.review)+'#notes');
  });
  app.post('/records/:id',(req,res)=>{
    const {user,session}=res.locals;
    if(!user) return res.sendStatus(403);
    const result=review.decide(req.params.id,user,req.body);
    if(result===403) return res.sendStatus(403);
    if(result===409) return res.status(409).render('conflict',{back:'/records/'+req.params.id,label:'Reload entry'});
    if(result!==200) return res.status(result).send('Check the reason and adjusted minutes. Go back to correct them.');
    session.notice=req.body.action==='note'?'Private note added.':'Saved to this entry.';
    res.redirect(303,'/records/'+req.params.id+reviewQuery(req.query.review));
  });
}

function reviewQuery(filter:unknown) {
  return typeof filter==='string'?'?review='+encodeURIComponent(filter):'';
}
