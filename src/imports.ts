import type { Express } from 'express';
import type { openStore } from './store.ts';
import { readSheet } from 'read-excel-file/node';
import { parse } from 'csv-parse/sync';
import { createHash,randomBytes,randomUUID } from 'node:crypto';
import { z } from 'zod';

const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const text=(value:unknown)=>value instanceof Date?value.toISOString().slice(0,10):String(value??'').trim();
type Row=Record<string,string>;

export function mountImports(app:Express,store:ReturnType<typeof openStore>){
  const {db,transaction}=store;
  let batch:{rows:Row[],hours:boolean,approved:boolean,token:string,csrf:string,expires:number,preview:string}|undefined;
  function inspect(rows:Row[],hours:boolean,today:string){
    const keys=new Set<string>();
    return rows.map(row=>{
      const email=row.email?.toLowerCase()||'';
      const member=db.prepare('SELECT id,chapter_id FROM accounts WHERE email=?').get(email);
      const chapter=db.prepare('SELECT id FROM chapters WHERE name=?').get(row.chapter||'');
      const key=digest(JSON.stringify([email,row.date,row.activity,row.minutes,row.reference||'']));
      let error='';
      if(!z.email().safeParse(email).success || email.length>254) error='Invalid personal email';
      else if(hours){
        if(!member || store.user(Number(member.id))?.status!=='active') error='No active member';
        else if(!z.iso.date().safeParse(row.date).success || row.date>today) error='Invalid service date';
        else if(!row.activity || row.activity.length>150 || (row.description?.length??0)>1500) error='Check activity or description';
        else if(!/^\d{1,4}$/.test(row.minutes)||Number(row.minutes)<1||Number(row.minutes)>1440) error='Invalid minutes';
        else if(keys.has(key)||db.prepare('SELECT key FROM imported WHERE key=?').get(key)) error='Duplicate';
      }else if(member || keys.has(email)) error='Duplicate';
      else if(!chapter || !row.name || row.name.length>100) error='Check chapter and name';
      keys.add(hours?key:email);
      const source=hours && member?db.prepare('SELECT source FROM moves WHERE account=? AND day>? ORDER BY id LIMIT 1').get(member.id,row.date||''):null;
      return {row,email,error,key,member:member?.id,chapter:hours?(source?.source??member?.chapter_id):chapter?.id};
    });
  }
  app.get('/imports',(_req,res)=>{
    if(res.locals.user?.role!=='operator') return res.sendStatus(403);
    res.render('imports',{items:[],codes:[],token:'',approved:false});
  });
  app.post('/imports',async(req,res)=>{
    const {user,csrf,org}=res.locals;
    if(user?.role!=='operator') return res.sendStatus(403);
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:org.zone}).format(new Date());
    if(req.file){
      const hours=req.body.kind==='hours';
      const approved=hours && req.body.approved==='on';
      let rows:Row[];
      try {
        const data:unknown[][]=/\.xlsx$/i.test(req.file.originalname)?await readSheet(req.file.buffer)
          :parse(req.file.buffer,{bom:true,skip_empty_lines:true,max_record_size:8192});
        const headers=data.shift()!.map(v=>text(v).toLowerCase());
        if(!data.length||data.length>500||headers.length>20||new Set(headers).size!==headers.length||
          !(hours?['email','activity','date','minutes']:['name','email','chapter']).every(h=>headers.includes(h))) throw Error();
        rows=data.map(values=>Object.fromEntries(headers.map((h,i)=>[h,text(values[i])])));
      }catch{return res.status(422).send('Check CSV or XLSX headers and file format. Use 1–500 rows.');}
      if(store.user(user.id)?.revision!==user.revision) return res.sendStatus(403);
      const items=inspect(rows,hours,today);
      const token=randomUUID();
      batch={rows,hours,approved,csrf,token,preview:JSON.stringify(items),expires:Date.now()+600000};
      setTimeout(()=>{if(batch?.token===token) batch=undefined;},600000).unref();
      return res.render('imports',{items,token,approved,codes:[]});
    }
    const b=batch;
    if(!b || b.token!==req.body.token || b.csrf!==csrf || b.expires<Date.now()) return res.sendStatus(409);
    batch=undefined;
    const codes:{email:string,code:string}[]=[];
    const ok=transaction(()=>{
      const items=inspect(b.rows,b.hours,today);
      if(JSON.stringify(items)!==b.preview || items.some(i=>i.error && i.error!=='Duplicate')) return false;
      for(const {row,email,error,key,member,chapter} of items){
        if(error) continue;
        let target=member;
        if(b.hours){
          const id=randomUUID(), status=b.approved?'approved':'pending', now=Date.now(),minutes=Number(row.minutes);
          const details=JSON.stringify({date:row.date,activity:row.activity,description:row.description||row.activity,
            mode:'duration',hours:String(Math.floor(minutes/60)),minutes:String(minutes%60),category:'',start:'',end:'',location:'',supervisor:''});
          db.prepare('INSERT INTO hours VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,member!,chapter!,status,minutes,row.activity,row.date,details,1,now);
          db.prepare('INSERT INTO hour_history VALUES(?,?,?,?,?,?)').run(id,1,user.id,status,details,now);
          if(b.approved) db.prepare("INSERT INTO decisions VALUES(?,1,'approve','Verified historical import',?,?)").run(id,minutes,minutes);
          db.prepare('INSERT INTO imported VALUES(?,?)').run(key,id);
        }else{
          target=db.prepare("INSERT INTO accounts(name,email,password_hash,role,chapter_id) VALUES(?,?,'unclaimed','member',?)")
            .run(row.name,email,chapter!).lastInsertRowid;
          const code=randomBytes(18).toString('base64url');
          db.prepare('INSERT INTO resets VALUES(?,?,?)').run(digest(code),target,Date.now()+900000);
          codes.push({email,code});
        }
        db.prepare('INSERT INTO audit(actor,action,chapter_id,target) VALUES(?,?,?,?)')
          .run(user.id,b.hours?(b.approved?'import_approved':'import_pending'):'import_member',chapter!,target!);
      }
      return true;
    });
    if(!ok) return res.status(409).send('Rows changed or invalid. Preview again.');
    res.render('imports',{items:[],token:'',codes,approved:false,notice:'Import complete. Duplicate rows skipped.'});
  });
}
