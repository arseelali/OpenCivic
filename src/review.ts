import type { DatabaseSync } from 'node:sqlite';
import type { Express } from 'express';
import type { User } from './store.ts';
import { z } from 'zod';

const decision = z.object({
  action:z.enum(['approve','reject','correct','adjust','note']),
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
    const row = db.prepare(base+' WHERE h.id=?').get(id);
    return row && (row.member===user.id || allowed(user,row)) ? row : undefined;
  }
  return {
    get,
    queue(user:User) {
      if(user.role==='member') return [];
      return db.prepare(base+` WHERE h.status='pending' AND (?!='chapter_officer' OR h.chapter=?)
        ORDER BY h.updated`).all(user.role,user.chapter_id);
    },
    notes:(id:string)=>db.prepare(`SELECT n.*,a.name FROM private_notes n JOIN accounts a
      ON n.actor=a.id WHERE entry=? ORDER BY n.updated DESC`).all(id),
    history:(id:string)=>db.prepare(`SELECT h.*,a.name,d.action,d.reason,d.before_minutes,d.after_minutes
      FROM hour_history h JOIN accounts a ON h.actor=a.id LEFT JOIN decisions d
      ON d.entry=h.entry AND d.revision=h.revision WHERE h.entry=? ORDER BY h.revision DESC`).all(id),
    decide(id:string,user:User,input:unknown) {
      return transaction(()=>{
        const row=get(id,user);
        if(!row || !allowed(user,row)) return 403;
        const parsed=decision.safeParse(input);
        if(!parsed.success) return 422;
        const {action,reason,minutes,revision}=parsed.data;
        if(row.revision!==revision) return 409;
        if(action!=='approve' && !reason) return 422;
        const now=Date.now();
        if(action==='note') {
          if(row.member===user.id) return 403;
          db.prepare('INSERT INTO private_notes VALUES(?,?,?,?)').run(id,user.id,reason,now);
          return 200;
        }
        if(row.status!=='pending') return 409;
        if(row.member===user.id && !db.prepare('SELECT self_approve FROM hour_policy').get()!.self_approve) return 403;
        const data=JSON.parse(String(row.details));
        const status={approve:'approved',reject:'rejected',correct:'correction',adjust:'pending'}[action];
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
  app.get('/review',(_req,res)=>{
    const {user}=res.locals;
    if(!user || user.role==='member') return res.sendStatus(403);
    res.render('review',{rows:review.queue(user)});
  });
  app.get('/records/:id',(req,res)=>{
    const {user,session}=res.locals;
    const row=user && review.get(req.params.id,user);
    if(!row) return res.sendStatus(404);
    const id=req.params.id;
    const officer=user.role!=='member' && row.status!=='draft';
    const privateAccess=officer && row.member!==user.id;
    res.render('record',{row,data:JSON.parse(row.details),officer,privateAccess,
      history:review.history(id),notes:privateAccess?review.notes(id):[],notice:session.notice});
    delete session.notice;
  });
  app.post('/records/:id',(req,res)=>{
    const {user,session}=res.locals;
    if(!user) return res.sendStatus(403);
    const result=review.decide(req.params.id,user,req.body);
    if(result===403) return res.sendStatus(403);
    if(result!==200) return res.status(result).send(result===409?
      'This entry changed. Reopen it before reviewing.':'Check the reason and adjusted minutes. Go back to correct them.');
    session.notice='Saved to this entry.';
    res.redirect(303,'/records/'+req.params.id);
  });
}
