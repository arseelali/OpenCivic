import type { DatabaseSync } from 'node:sqlite';
import type { Express,Request } from 'express';
import type { openStore } from './store.ts';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';

export function customFields(db:DatabaseSync){
  function list(scope:string,subject='',staff=false) {
    return db.prepare(`SELECT f.*,a.value FROM fields f LEFT JOIN answers a
      ON a.field=f.id AND a.subject=? WHERE scope=? AND staff=? AND enabled=1 ORDER BY position,id`)
      .all(subject,scope,Number(staff));
  }
  async function prepare(req:Request,scope:string,subject:string,staff:boolean,strict:boolean){
    const files=Array.isArray(req.files)?req.files:[];
    const writes:Array<[number,string,Buffer|null]>=[];
    const fields=list(scope,subject,staff);
    for(const f of fields){
      const key='extra'+f.id;
      const file=files.find(upload=>upload.fieldname===key);
      const visible=!f.parent || (fields.some(p=>p.id===f.parent) && req.body['extra'+f.parent]===f.expected);
      const raw=req.body[key];
      let value=visible && typeof raw==='string'?raw.trim():'';
      if(f.kind==='file'){
        if(!visible || (!file && f.value)) continue;
        if(file && req.body.action==='auto') continue;
        value=file?.originalname || '';
        if(file){
          const type=await fileTypeFromBuffer(file.buffer).catch(()=>null);
          if(!type || !['jpg','png','webp','pdf','docx','gif','avif','heic','bmp','tif'].includes(type.ext)
            || type.ext!==value.split('.').pop()?.toLowerCase().replace(/^jpeg$/,'jpg')) return null;
        }
      }
      if(strict && visible && f.required && !value) return null;
      if(value && (value.length>1000 || (f.kind==='date' && !z.iso.date().safeParse(value).success)
        || (f.kind==='checkbox' && value!=='yes') ||
        (f.kind==='dropdown' && !String(f.options).split('|').includes(value)))) return null;
      writes.push([Number(f.id),value,f.kind==='file' && file?file.buffer:null]);
    }
    return (key:string)=>{
      const save=db.prepare('INSERT OR REPLACE INTO answers VALUES(?,?,?,?)');
      for(const [id,value,content] of writes) save.run(key,id,value,content);
    };
  }
  return {list,prepare};
}

export function mountFields(app:Express,store:ReturnType<typeof openStore>){
  const {db,transaction}=store;
  const fields=customFields(db);
  app.use((req,res,next)=>{
    res.locals.custom=fields.list;
    res.locals.formValues=req.body??{};
    next();
  });
  app.get('/fields',(_req,res)=>{
    if(res.locals.user?.role!=='operator') return res.sendStatus(403);
    res.render('fields',{definitions:db.prepare('SELECT * FROM fields ORDER BY scope,position,id').all()});
  });
  app.post('/fields',(req,res)=>{
    if(res.locals.user?.role!=='operator') return res.sendStatus(403);
    const parsed=z.object({id:z.coerce.number().int().default(0),scope:z.enum(['profile','hour']),
      kind:z.enum(['text','dropdown','checkbox','date','file']),label:z.string().trim().min(1).max(100),
      options:z.string().max(1000).default(''),position:z.coerce.number().int().min(0).max(999),
      parent:z.coerce.number().int().default(0),expected:z.string().trim().max(100).default('')}).safeParse(req.body);
    if(!parsed.success) return res.sendStatus(422);
    const {id,scope,kind,label,options,position,parent,expected}=parsed.data;
    const staff=Number(req.body.staff==='on');
    const choices=options.split('|').map(s=>s.trim()).filter(Boolean).join('|');
    if(kind==='dropdown' && !choices) return res.status(422).send('Add choices separated by |.');
    if(parent && (!expected || parent===id ||
      !db.prepare("SELECT id FROM fields WHERE id=? AND scope=? AND staff=? AND parent=0 AND kind!='file' AND enabled=1").get(parent,scope,staff)
      || db.prepare('SELECT id FROM fields WHERE parent=?').get(id || -1)))
      return res.status(422).send('Choose an unconditional field on the same form with the same visibility and supply a matching value.');
    const values=[label,choices,Number(req.body.required==='on'),Number(req.body.enabled==='on'),position,parent,expected];
    if(id){
      if(!db.prepare('UPDATE fields SET label=?,options=?,required=?,enabled=?,position=?,parent=?,expected=? WHERE id=? AND scope=? AND kind=? AND staff=?')
        .run(...values,id,scope,kind,staff).changes) return res.sendStatus(409);
    } else db.prepare('INSERT INTO fields(label,options,required,enabled,position,parent,expected,scope,kind,staff) VALUES(?,?,?,?,?,?,?,?,?,?)').run(...values,scope,kind,staff);
    res.redirect(303,'/fields');
  });
  function access(subject:string,user:import('./store.ts').User){
    if(!user) return;
    if(subject.startsWith('p')){
      const person=store.user(Number(subject.slice(1)));
      if(!person || subject!=='p'+person.id) return;
      if(user.id===person.id) return 'owner';
      if(user.role!=='member' && (user.role!=='chapter_officer'||person.chapter_id===user.chapter_id)) return 'staff';
    } else {
      const row=store.hours.review.get(subject,user);
      if(row) return row.member===user.id?'owner':'staff';
    }
  }
  app.get('/answers/:subject/:id',(req,res)=>{
    const {subject,id}=req.params;
    const role=access(subject,res.locals.user);
    const answer=db.prepare(`SELECT a.*,f.staff FROM answers a JOIN fields f ON f.id=a.field
      WHERE subject=? AND field=? AND enabled=1`).get(subject,Number(id));
    if(!role || !answer?.content || (answer.staff && role!=='staff')) return res.sendStatus(404);
    res.attachment(String(answer.value)).type('application/octet-stream').send(Buffer.from(answer.content as Uint8Array));
  });
  app.post('/answers/:subject',async(req,res)=>{
    const {subject}=req.params;
    const {user}=res.locals;
    const scope=subject.startsWith('p')?'profile':'hour';
    if(access(subject,user)!=='staff') return res.sendStatus(403);
    const save=await fields.prepare(req,scope,subject,true,true);
    if(!save) return res.status(422).send('Check required fields and file formats.');
    if(store.user(user.id)?.revision!==user.revision || access(subject,user)!=='staff') return res.sendStatus(403);
    transaction(()=>save(subject));
    res.redirect(303,scope==='profile'?'/profiles/'+subject.slice(1):'/records/'+subject);
  });
}
