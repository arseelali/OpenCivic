import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fixture } from './fixture.mjs';
import { DatabaseSync } from 'node:sqlite';
import { zipSync,strToU8 } from 'fflate';

function client(site) {
  let cookie = '';
  let csrf;
  return async (path, fields, status = fields ? 303 : 200) => {
    if (fields instanceof FormData) fields.set('csrf',csrf);
    const response = await fetch(site.url + path, {
      method: fields ? 'POST' : 'GET', redirect: 'manual',
      headers: { cookie },
      body: fields instanceof FormData ? fields : fields ? new URLSearchParams({ csrf, ...fields }) : undefined,
    });
    const html = await response.text();
    const fresh = response.headers.get('set-cookie');
    if (fresh) {
      assert.match(fresh, /HttpOnly/);
      cookie = fresh.split(';')[0];
    }
    csrf = html.match(/name="csrf" value="([^"]+)"/)?.[1] ?? csrf;
    assert.equal(response.status, status, path + ': ' + html.slice(0,100));
    return html;
  };
}

const account = { name: 'Jordan', email: 'jordan@example.org',
  password: 'Fixture-password1', confirmation: 'Fixture-password1' };
const org = { organization: 'Food & Friends', chapter: 'Central', zone: 'UTC' };

async function install(t, deliver) {
  const site = await fixture(deliver);
  t.after(() => site.cleanup());
  const admin = client(site);
  await admin('/setup');
  await admin('/setup', { ...org, key: site.key });
  await admin('/setup/operator', account);
  await admin('/');
  return { site, admin };
}

test('member profiles, privacy, photo policy and account changes',async t=>{
  const {admin,member}=await submission(t);
  await member('/profiles/1',null,404);
  assert.match(await member('/profiles/2'),/OC-000002/);
  const form=new FormData();
  form.set('name','Taylor'); form.set('bio','Helper'); form.set('version','0');
  form.set('photo',new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')]),'avatar.png');
  await member('/profiles/2',form);
  assert.match(await admin('/profiles/2'),/Helper/);
  await admin('/profiles/2/photo');
  await admin('/member-settings',{prefix:'HELP'});
  await member('/profiles/2/photo',null,404);
  assert.match(await member('/profiles/2'),/HELP-000002/);
  await admin('/profiles/2',{version:1,name:'Taylor',bio:'Changed'});
  await member('/profiles/2',{version:1,name:'Stale'},409);
  await member('/account',{email:'other@example.org',current:'bad'},403);
  await member('/account',{email:'other@example.org',current:account.password,password:'NewSecret1',confirmation:'NewSecret1'});
  await member('/profiles/2',null,404);
  await member('/login');
  await member('/login',{email:'other@example.org',password:'NewSecret1'});
  assert.match(await member('/profiles/2'),/Changed/);
});
test('membership lifecycle blocks stale access and restores history',async t=>{
  const {admin,member}=await submission(t);
  const change={ids:2,status:'suspended',confirm:'yes'};
  await admin('/membership/status',change,422);
  await admin('/membership/status',{...change,reason:'Pause'});
  await member('/hours',null,302);
  const login={...account,email:'volunteer@example.org'};
  await member('/login');
  await member('/login',login,403);
  for(const status of ['alumni','inactive','active']){
    await admin('/membership/status',{...change,status});
    await member('/login',login);
    assert.match(await member('/hours'),/Cleanup/);
    await member('/hours/new',null,status==='active'?302:403);
    await member('/logout',{});
    await member('/login');
  }
});
test('transfer requests and manual officer moves keep historical credit',async t=>{
  const {admin,member,path}=await submission(t);
  await admin('/chapters',{chapter:'West'});
  const code=[...(await admin('/')).matchAll(/<code>([^<]+)/g)][1][1];
  const url='/profiles/2/transfer';
  await member(url,{action:'manual',destination:2},409);
  await member(url,{action:'request',code});
  const requested=(await admin('/profiles/2')).match(/name="requested" value="(\d+)"/)[1];
  await admin(url,{action:'approve',requested});
  await admin(url,{action:'approve',requested},409);
  await member('/hours',null,302);
  assert.match(await admin(path),/Central/);
  await admin('/roles',{id:2,role:'chapter_officer'});
  await admin(url,{action:'manual',destination:1,keep:'on'});
  assert.match(await admin('/profiles/2'),/Chapter officer/);
  await admin(url,{action:'manual',destination:2});
  await member('/login');
  await member('/login',{...account,email:'volunteer@example.org'});
  await member('/members',null,403);
  await member('/hours');
  await member('/hours/'+crypto.randomUUID(),{action:'submit',revision:0,date:'2025-01-02',activity:'Late entry',description:'Help',minutes:15});
  assert.match(await member('/hours.csv'),/"Central","2025-01-02","Late entry"/);
});
test('custom conditional fields and private answers',async t=>{
  const {admin,member,path}=await submission(t);
  await admin('/fields');
  const field={scope:'hour',kind:'text',label:'Transport',position:1,enabled:'on'};
  await admin('/fields',field);
  await admin('/fields',{...field,label:'Other details',parent:1,expected:'Other',required:'on'});
  await admin('/fields',{...field,label:'Officer rating',staff:'on'});
  const data={revision:1,action:'submit',date:'2025-01-01',activity:'Cleanup',description:'Help',minutes:45,extra1:'Other'};
  const entry=path.replace('records','hours');
  await member(entry,data,422);
  await member(entry,{...data,extra2:'Walking'});
  assert.match(await member(path),/Walking/);
  const url=path.replace('records','answers');
  await member(url,{extra3:'Fake'},403);
  await admin(url,{extra3:'Excellent'});
  assert.match(await admin(path),/Excellent/);
  assert.doesNotMatch(await member(path),/Excellent|Officer rating/);
});
test('operator import preview, validation and retry',async t=>{
  const {admin,member}=await submission(t);
  await member('/imports',null,403);
  const book=zipSync({
    'xl/workbook.xml':strToU8('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Members" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/worksheets/sheet1.xml':strToU8('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+
      [['name','email','chapter'],['Morgan','morgan@example.org','Central']].map((cells,i)=>
        '<row r="'+(i+1)+'">'+cells.map((v,j)=>'<c r="'+'ABC'[j]+(i+1)+'" t="inlineStr"><is><t>'+v+'</t></is></c>').join('')+'</row>').join('')+
      '</sheetData></worksheet>'),
  });
  const excel=new FormData();
  excel.set('kind','members');excel.set('sheet',new Blob([book]),'members.xlsx');
  assert.match(await admin('/imports',excel,200),/Morgan/);
  async function upload(kind,csv){
    const form=new FormData();
    form.set('kind',kind);form.set('approved','on');form.set('sheet',new Blob([csv]),'test.csv');
    const page=await admin('/imports',form,200);
    return page.match(/name="token" value="([^"]+)"/)?.[1];
  }
  const csv='email,activity,minutes,date\nnew@example.org,Prep,60,2025-03-04';
  assert.equal(await upload('hours',csv),undefined);
  const token=await upload('members','name,email,chapter\nAlex,new@example.org,Central');
  assert.ok(token);
  await admin('/imports',{token},200);
  await admin('/imports',{token},409);
  for(let i=0;i<2;i++)await admin('/imports',{token:await upload('hours',csv)},200);
  assert.equal((await admin('/review.csv')).match(/"Prep","approved","60","60"/g).length,1);
});
test('scheduled removal restores then erases with scoped historical totals',async t=>{
  const {admin,member,path,site}=await submission(t);
  await admin(path,{action:'approve',revision:1});
  const url='/profiles/2/removal';
  const remove={action:'remove',confirm:'yes'};
  await member(url,remove,403);
  await admin(url,remove);
  assert.match(await admin('/profiles/2'),/Restore membership/);
  await member('/hours',null,302);
  await admin('/membership/status',{ids:2,status:'active',confirm:'yes'},403);
  await admin(url,{...remove,action:'restore'});
  await member('/login');
  await member('/login',{...account,email:'volunteer@example.org'});
  await member('/hours');
  await admin(url,remove);
  const db=new DatabaseSync(join(site.directory,'opencivic.sqlite'));
  db.exec('UPDATE removals SET deadline=0');
  db.close();
  await site.restart();
  await admin('/login');
  await admin('/login',account);
  assert.doesNotMatch(await admin('/members'),/volunteer@example.org/);
  await admin('/profiles/2',null,404);
  await admin(path,null,404);
  const csv=await admin('/review.csv');
  assert.match(csv,/"Former members","Central","2025-01-01","Historical total","approved","45","45"/);
  assert.doesNotMatch(csv,/Cleanup/);
});
test('registration upload and officer recovery stay in scope',async t=>{
  const sent=[];
  const {admin,site}=await install(t,async address=>{sent.push(address);});
  await admin('/fields',{label:'Authorization',kind:'file',scope:'profile',required:'on',enabled:'on',position:1});
  const code=(await admin('/')).match(/<code>([^<]+)/)[1];
  const person=client(site);
  assert.match(await person('/join'),/Authorization/);
  const form=new FormData();
  for(const [k,v] of Object.entries({...account,email:'helper@example.org',code})) form.set(k,v);
  await person('/join',form,422);
  form.set('extra1',new Blob(['%PDF-1.4 synthetic']),'proof.pdf');
  await person('/join',form);
  assert.equal(await person('/answers/p2/1'),'%PDF-1.4 synthetic');
  assert.equal(await admin('/answers/p2/1'),'%PDF-1.4 synthetic');
  await admin('/profiles/2/reset',{email:'alternate@example.org'});
  assert.deepEqual(sent,['helper@example.org']);
  await admin('/chapters',{chapter:'West'});
  await admin('/profiles/2/transfer',{action:'manual',destination:2});
  await admin('/roles',{id:2,role:'chapter_officer'});
  await person('/login');
  await person('/login',{...account,email:'helper@example.org'});
  await person('/profiles/1',null,404);
  await person('/answers/p1/1',null,404);
});

test('officer boundaries, settings and atomic handover', async t => {
  const { site, admin } = await install(t);
  await admin('/chapters', { chapter: 'West' });
  const [central, west] = [...(await admin('/')).matchAll(/<code>([^<]+)<\/code>/g)].map(m => m[1]);
  async function join(name, code) {
    const visit = client(site);
    const email = name + '@example.org';
    await visit('/join');
    await visit('/join', { ...account, name, email, code });
    await visit('/');
    return { visit, login: async () => {
      await visit('/login');
      await visit('/login', {email, password: account.password});
      return visit('/');
    } };
  }
  const alex = await join('alex', central);
  const maya = await join('maya', west);
  await maya.visit('/members', null, 403);
  await admin('/roles', { id:2, role:'org_officer' });
  await alex.visit('/members', null, 403);
  await alex.login();
  assert.match(await alex.visit('/members'), /maya@example.org/);
  await alex.visit('/roles', { id:3, role:'org_officer' }, 403);
  await alex.visit('/roles', { id:3, role:'chapter_officer' });
  const view = await maya.login();
  assert.ok(view.includes(west) && !view.includes(central));
  assert.doesNotMatch(await maya.visit('/members'), /alex@example.org/);
  await maya.visit('/chapters/1/rotate', {}, 403);
  await maya.visit('/chapters/2/rotate', {});
  await maya.visit('/roles', { id:1, role:'member' }, 403);
  await alex.visit('/settings', org, 403);
  await admin('/settings', {organization:'New pantry', zone:'America/Chicago'});
  assert.match(await admin('/settings'), /New pantry/);
  await admin('/transfer', {id:2,password:'wrong'});
  assert.match(await admin('/settings'), /Transfer failed/);
  await admin('/transfer', {id:2,password:account.password});
  await admin('/settings', null, 403);
  await alex.visit('/settings', null, 403);
  assert.match(await alex.login(), /Server operator/);
  await alex.visit('/settings');
  await admin('/login');
  await admin('/login', account);
  await admin('/settings', null, 403);
});

test('email and host recovery invalidate sessions and all outstanding codes', async t => {
  const mail = [];
  const { site, admin } = await install(t, async (to,message) => mail.push({to,...message}));
  const visitor = client(site);
  await visitor('/forgot');
  await visitor('/forgot', {email:'unknown@example.org'});
  assert.equal(mail.length, 0);
  await visitor('/forgot', {email:account.email});
  assert.equal(mail[0].to, account.email);
  await visitor('/reset');
  const local = spawnSync(process.execPath,['dist/recover.js'], {
    env:{ ...process.env,DATA_DIR:site.directory }, encoding:'utf8',
  });
  assert.equal(local.status,0);
  const code = local.stdout.trim().split(' ').at(-1);
  const password = 'Pantry12';
  const emailed = mail[0].text.match(/\b\d{6}\b/)[0];
  const body = {email:account.email,code:emailed,password,confirmation:password};
  await visitor('/reset', {...body,email:'different@example.org'}, 422);
  assert.equal(mail.length,1);
  await visitor('/reset', body);
  assert.equal(mail[1].to, account.email);
  assert.match(mail[1].subject,/password was changed/);
  assert.match(mail[1].text,/reset your password immediately/);
  assert.ok(!mail[1].text.includes(password) && !mail[1].text.includes(emailed));
  await admin('/settings', null, 403);
  await visitor('/reset', body, 422);
  await visitor('/reset', {...body,code}, 422);
  assert.equal(mail.length,2);
  await visitor('/login', account, 401);
  await visitor('/login', {email:account.email,password});
  await visitor('/settings');
});

test('email code retries are bounded and repeated requests are throttled', async t => {
  const mail = [];
  const {site} = await install(t, async (_,message) => mail.push(message));
  const visit = client(site);
  await visit('/forgot');
  await visit('/forgot', {email:account.email});
  await visit('/forgot', {email:account.email});
  assert.equal(mail.length,1);
  const code = mail[0].text.match(/\b\d{6}\b/)[0];
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i=0; i<5; i++) await visit('/reset', {...account,code:wrong},422);
  await visit('/reset', {...account,code},422);
  assert.equal(mail.length,1);
});

test('personal ledger separates approved minutes, pending time and other accounts', async t => {
  const {site, admin} = await install(t);
  const code = (await admin('/')).match(/<code>([^<]+)/)[1];
  const other = client(site);
  await other('/join');
  await other('/join', {...account,email:'other@example.org',code});
  const db = new DatabaseSync(join(site.directory,'opencivic.sqlite'));
  db.exec("INSERT INTO hours VALUES ('a',1,1,'approved',77,'Sorting','2026-01-01','{}',1,1),('b',1,1,'pending',13,'Packing','2026-01-02','{}',1,2)");
  db.close();
  const html = await admin('/hours');
  assert.match(html,/1 h 17 min/);
  assert.match(html,/0 h 13 min/);
  assert.doesNotMatch(await other('/hours'),/Sorting|Packing|1 h 17 min/);
});

test('draft to pending, edit and withdrawal use optimistic revisions', async t => {
  const {admin} = await install(t);
  await admin('/categories',{category:'Outreach'});
  const route = '/hours/12345678-1234-4123-9123-123456789abc';
  const entry = { activity:'School outreach', category:'Outreach', date:'2025-01-01',
    hours:'1', minutes:'17', description:'Prepared flyers' };
  await admin(route,{...entry,revision:0,action:'draft'});
  assert.match(await admin(route),/Prepared flyers/);
  await admin(route,{...entry,revision:1,action:'submit'});
  await admin(route,{...entry,revision:1,action:'submit'},409);
  assert.match(await admin('/hours'),/1 h 17 min/);
  await admin(route,{...entry,revision:2,action:'submit',minutes:'20'});
  assert.match(await admin('/hours'),/1 h 20 min/);
  await admin(route,{revision:3,action:'withdraw'});
  assert.match(await admin('/hours'),/Pending<strong>0 h 0 min/);
});

async function submission(t) {
  const {site,admin}=await install(t);
  const member=client(site);
  const code=(await admin('/')).match(/<code>([^<]+)/)[1];
  await member('/join');
  await member('/join',{...account,email:'volunteer@example.org',code});
  await member('/');
  const id=crypto.randomUUID();
  await member('/hours/'+id,{activity:'Cleanup',description:'Park',date:'2025-01-01',minutes:45,action:'submit',revision:0});
  return {site,admin,member,path:'/records/'+id};
}
test('deletion requires the current owner revision, removes evidence and excludes deleted work everywhere',async t=>{
  const {admin,member,path}=await submission(t);
  const entry=path.replace('/records/','/hours/');
  const form=new FormData();
  for(const [key,value] of Object.entries({activity:'Cleanup',date:'2025-01-01',description:'Park',minutes:45,revision:1,action:'submit'})) form.set(key,value);
  form.set('proof',new Blob(['%PDF-1.4 proof']),'proof.pdf');
  await member(entry,form);
  const file=(await admin(path)).match(/href="(\/evidence\/[^"]+)/)[1];
  await admin(path,{revision:2,action:'adjust',minutes:30,reason:'Timing changed'});
  await admin(path,{revision:3,action:'note',reason:'Review later'});
  await admin(entry+'/delete',{revision:3},404);
  await member(entry+'/delete',{revision:2},409);
  await member(entry+'/delete',{revision:3,csrf:''},403);
  assert.match(await member('/hours'),/Timing changed/);
  await member(entry+'/delete',{revision:3});
  for(const who of [admin,member]) {
    await who(path,null,404);
    await who(file,null,404);
  }
  for(const url of ['/','/hours','/hours.csv']) assert.doesNotMatch(await member(url),/Cleanup|Timing changed|0 h 30 min/);
  for(const url of ['/review','/review.csv']) assert.doesNotMatch(await admin(url),/Cleanup/);
  await admin(path,{action:'approve',revision:3},403);
  await member(entry,null,404);
  await member(entry,{revision:0,action:'auto',activity:'From stale tab'},409);
  const draft='/hours/'+crypto.randomUUID();
  await member(draft,{revision:0,action:'draft',activity:'Not ready'});
  await member(draft+'/delete',{revision:1});
  await member(draft+'/delete',{revision:1},404);
  await member(draft,{revision:1,action:'auto',activity:'Stale'},409);
  assert.doesNotMatch(await member('/hours'),/Not ready|Stale/);
});

test('private notes require their author, reviewer access and a matching version',async t=>{
  const {site,admin,member,path}=await submission(t);
  const other=client(site);
  const code=(await admin('/')).match(/<code>([^<]+)/)[1];
  const credentials={...account,email:'officer@example.org'};
  await other('/join');
  await other('/join',{...credentials,code});
  await admin('/roles',{id:3,role:'org_officer'});
  await other('/login');
  await other('/login',credentials);
  await other('/');
  await admin(path,{revision:1,action:'note',reason:'First version'});
  const version=async()=> {
    const html=await admin(path);
    return {note:html.match(/name="note" value="(\d+)"/)[1],updated:html.match(/name="updated" value="(\d+)"/)[1]};
  };
  const note=await version();
  const endpoint=path+'/notes';
  const edit={...note,action:'edit',body:'Changed note'};
  assert.doesNotMatch(await other(path),/Edit note|Delete note/);
  await other(endpoint,edit,409);
  await other(endpoint,{...note,action:'delete'},409);
  await member(endpoint,edit,403);
  await admin(endpoint,{...edit,body:' '},422);
  await admin(endpoint,edit);
  await admin(endpoint,{...note,action:'delete'},409);
  assert.match(await other(path),/Changed note/);
  assert.doesNotMatch(await member(path),/Changed note|First version/);
  await admin(endpoint,{...await version(),action:'delete'});
  assert.doesNotMatch(await other(path),/First version|Changed note/);
  await admin(path,{action:'approve',revision:1});
  await member(path.replace('/records/','/hours/')+'/delete',{revision:2},409);
  assert.match(await member('/hours.csv'),/"approved","45","45"/);
});

test('scoped individual review, transparent adjustments and private notes', async t=>{
  const {admin,member,path}=await submission(t);
  assert.match(await admin('/review'),/Cleanup/);
  await member(path,{revision:1,action:'approve'},403);
  await admin(path,{revision:1,action:'note',reason:'Internal only'});
  await admin(path,{revision:1,action:'adjust',minutes:30},422);
  await admin(path,{revision:1,action:'adjust',minutes:30,reason:'Left early'});
  await admin(path,{revision:1,action:'approve'},409);
  await admin(path,{revision:2,action:'approve'});
  assert.match(await admin(path),/Internal only/);
  const record=await member(path);
  assert.doesNotMatch(record,/Internal only/);
  assert.match(record,/45 → 30 min/);
  assert.match(await member('/hours'),/0 h 30 min/);
});
test('appeals can repeat, revocation removes credit once', async t=>{
  const {admin,member,path}=await submission(t);
  await admin(path,{revision:1,action:'reject'},422);
  await admin(path,{revision:1,action:'reject',reason:'Missing proof'});
  await member(path,{revision:2,action:'appeal',reason:'See supervisor'});
  await admin(path,{revision:3,action:'reject',reason:'Not confirmed'});
  await member(path,{revision:4,action:'appeal',reason:'Confirmed now'});
  assert.match(await admin('/review'),/escalated/);
  await admin(path,{revision:5,action:'approve'});
  await admin(path,{revision:6,action:'revoke'},422);
  await admin(path,{revision:6,action:'revoke',reason:'Duplicate'});
  await admin(path,{revision:6,action:'revoke',reason:'Duplicate'},409);
  assert.match(await member('/hours'),/Approved<strong>0 h 0 min/);
});
test('notices and CSV exclude internal notes and respect ownership', async t=>{
  const {admin,member,path}=await submission(t);
  await admin(path,{revision:1,action:'note',reason:'Officer note'});
  await admin(path,{revision:1,action:'reject',reason:'Needs review'});
  assert.match(await member('/'),/Needs review/);
  await member(path,{revision:2,action:'appeal',reason:'Check again'});
  await admin(path,{revision:3,action:'approve'});
  assert.match(await member('/hours'),/Review updates/);
  assert.doesNotMatch(await member('/hours'),/Officer note/);
  assert.match(await member('/hours.csv'),/"approved","45","45"/);
  assert.doesNotMatch(await admin('/hours.csv'),/Cleanup/);
  await member('/review.csv',null,403);
  assert.match(await admin('/review.csv'),/Cleanup/);
  assert.doesNotMatch(await admin('/review.csv'),/Officer note/);
});
test('operator policies enforce deadlines and evidence but only flag duplicates and limits',async t=>{
  const {admin,member}=await submission(t);
  const limits={daily:60,deadline:1,files:3,mb:2};
  await member('/hour-policy',limits,403);
  await admin('/hour-policy',limits);
  const route='/hours/'+crypto.randomUUID();
  const data={activity:'Cleanup',description:'Park',date:'2025-01-01',minutes:45,action:'submit',revision:0};
  assert.match(await member(route,data,422),/deadline has passed/);
  await admin('/hour-policy',{...limits,deadline:0,required:'on'});
  assert.match(await member(route,data,422),/Attach supporting evidence/);
  await admin('/hour-policy',{...limits,deadline:0});
  await member(route,data);
  const queue=await admin('/review');
  assert.match(queue,/exceeded by 30 min/);
  assert.match(queue,/Possible duplicate/);
  const id=crypto.randomUUID();
  await admin('/hours/'+id,data);
  await admin('/records/'+id,{revision:1,action:'approve'},403);
  await admin('/hour-policy',{...limits,self:'on'});
  await admin('/records/'+id,{revision:1,action:'approve'});
});
test('chapter boundaries protect evidence, review and CSV, including direct requests',async t=>{
  const {site,admin,member,path}=await submission(t);
  const form=new FormData();
  for(const [k,v] of Object.entries({activity:'Cleanup',date:'2025-01-01',description:'Work',minutes:45,revision:1,action:'submit'})) form.set(k,v);
  form.set('proof',new Blob(['%PDF-1.4 test only']),'record.pdf');
  await member(path.replace('/records/','/hours/'),form);
  const proof=(await admin(path)).match(/href="(\/evidence\/[^"]+)/)[1];
  await admin('/chapters',{chapter:'West'});
  const code=[...(await admin('/')).matchAll(/<code>([^<]+)/g)][1][1];
  const officer=client(site);
  const credentials={...account,email:'west@example.org'};
  await officer('/join');
  await officer('/join',{...credentials,code});
  await admin('/roles',{id:3,role:'chapter_officer'});
  await officer('/login');
  await officer('/login',credentials);
  await officer(path,null,404);
  await officer(proof,null,404);
  await officer(path,{action:'approve',revision:2},403);
  assert.doesNotMatch(await officer('/review.csv'),/Cleanup/);
  assert.equal(await admin(proof),'%PDF-1.4 test only');
});
test('schema v1 upgrades without losing the operator', async t => {
  const { site, admin } = await install(t);
  const db = new DatabaseSync(join(site.directory,'opencivic.sqlite'));
  db.exec(' DROP TABLE moves; DROP TABLE requests; DROP TABLE fields; DROP TABLE answers; DROP TABLE imported; DROP TABLE removals; DROP TABLE anonymous_hours; DROP TRIGGER make_profile; DROP TABLE profiles; DROP TABLE member_settings; DROP TABLE decisions; DROP TABLE private_notes; DROP TABLE evidence; DROP TABLE hour_policy; DROP TABLE hour_history; DROP TABLE categories; DROP TABLE hours; DROP TABLE resets; DROP INDEX account_chapter; ALTER TABLE audit DROP COLUMN target; ALTER TABLE accounts DROP COLUMN revision; PRAGMA user_version=1');
  db.close();
  await site.restart();
  await admin('/login');
  await admin('/login', account);
  await admin('/settings');
});

test('first-run setup closes atomically, accounts persist and sessions expire on restart', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const a = client(site);
  const b = client(site);
  await a('/setup');
  await b('/setup');
  await a('/setup', { ...org, key: site.key, csrf: 'expired' }, 403);
  await a('/setup', { ...org, key: 'bad' }, 422);
  await a('/setup', { ...org, key: site.key });
  await b('/setup', { ...org, key: site.key });
  for (const password of ['Abcdef1', 'all-lowercase1', 'ALL-UPPERCASE1', 'No-number-here']) {
    const error = await a('/setup/operator', { ...account, password, confirmation: password }, 422);
    assert.match(error, /Password requirements missing/);
    assert.ok(!error.includes(password));
  }
  const { confirmation, ...unconfirmed } = account;
  await a('/setup/operator', unconfirmed, 422);
  await a('/setup/operator', { ...account, confirmation: 'different' }, 422);
  await Promise.all([a('/setup/operator', account), b('/setup/operator', account)]);
  assert.equal(existsSync(join(site.directory,'setup-key.txt')), false);
  await site.restart();
  await a('/', null, 302);
  await a('/setup', null, 303);
  await a('/login');
  await a('/login', { ...account, password: 'incorrect-password' }, 401);
  await a('/login', account);
  const home = await a('/');
  assert.match(home, /Food &amp; Friends/);
  assert.match(home, /Server operator/);
  await a('/logout', {});
  await a('/', null, 302);
});

test('rotating a code blocks new joins with the old code and limits member access', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const admin = client(site);
  const member = client(site);
  await admin('/setup');
  await admin('/setup', { ...org, key: site.key });
  await admin('/setup/operator', account);
  const code = html => html.match(/<code>([^<]+)<\/code>/)[1];
  const old = code(await admin('/'));
  await admin('/chapters', { chapter: 'South' });
  await admin('/chapters', { chapter: 'south' }, 422);
  await admin('/chapters/1/rotate', {});
  const fresh = code(await admin('/'));
  assert.notEqual(old, fresh);
  const details = { ...account, email: 'maya@example.org', name: 'Maya' };
  await member('/join');
  await member('/join', { ...details, code: fresh, confirmation: '' }, 422);
  await member('/join', { ...details, code: old }, 422);
  await member('/join', { ...details, code: fresh });
  const home = await member('/');
  assert.match(home, /Central/);
  assert.ok(!home.includes(fresh) && !home.includes('South'));
  await member('/chapters', { chapter: 'North' }, 403);
  await member('/chapters/1/rotate', {}, 403);
  await admin('/chapters/1/rotate', {});
  assert.match(await member('/'), /Membership confirmed/);
});

test('a snapshot restores the operator and chapter to an empty data directory only', async t => {
  const site = await fixture();
  t.after(() => site.cleanup());
  const admin = client(site);
  await admin('/setup');
  await admin('/setup', { ...org, key: site.key });
  await admin('/setup/operator', account);
  const restoreDir = join(site.directory, 'recovered');
  await admin('/');
  const route = '/hours/'+crypto.randomUUID();
  const form = new FormData();
  form.set('revision','0');
  form.set('action','draft');
  form.set('proof',new Blob(['not a pdf']),'test.pdf');
  await admin(route,form,422);
  form.set('proof',new Blob(['%PDF-1.4 synthetic']),'test.pdf');
  form.append('proof',new Blob(['%PDF-1.4 second']),'second.pdf');
  await admin(route,form);
  const file = (await admin(route)).match(/href="(\/evidence\/[^"]+)/)[1];
  await client(site)(file,null,404);
  function snapshot(action, directory) {
    return spawnSync(process.execPath,
      ['scripts/snapshot.mjs', action, join(site.directory, 'copy.sqlite')],
      { env: { ...process.env, DATA_DIR: directory }, encoding: 'utf8' });
  }
  const save = snapshot('save', site.directory);
  assert.equal(save.status, 0, save.stderr);
  assert.match(snapshot('restore', site.directory).stderr, /EEXIST/);
  const restore = snapshot('restore', restoreDir);
  assert.equal(restore.status, 0, restore.stderr);
  await site.restart(restoreDir);
  await admin('/login');
  await admin('/login', account);
  assert.match(await admin('/'), /Central/);
  assert.equal(await admin(file),'%PDF-1.4 synthetic');
});
