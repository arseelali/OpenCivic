import type { DatabaseSync } from 'node:sqlite';

// Run at startup and while the server is online. Keep the numeric account
// tombstone so old audit IDs can never refer to a different person.
export function expireRemovals(db:DatabaseSync,transaction:<T>(op:()=>T)=>T){
  const now=Date.now();
  if(!db.prepare('SELECT 1 FROM removals WHERE deadline<=?').get(now)) return;
  transaction(()=>{
    for(const {account} of db.prepare(`SELECT account FROM removals JOIN profiles USING(account)
        WHERE deadline<=? AND status='removing'`).all(now)){
      db.prepare(`INSERT INTO anonymous_hours SELECT chapter,service_date,sum(minutes)
        FROM hours WHERE member=? AND status='approved' GROUP BY chapter,service_date
        ON CONFLICT(chapter,day) DO UPDATE SET minutes=minutes+excluded.minutes`).run(account);
      for(const [table,column] of [['imported','entry'],['answers','subject'],['private_notes','entry'],
        ['decisions','entry'],['hour_history','entry'],['evidence','entry']]){
        db.prepare('DELETE FROM '+table+' WHERE '+column+' IN (SELECT id FROM hours WHERE member=?)').run(account);
      }
      db.prepare('DELETE FROM hours WHERE member=?').run(account);
      db.prepare('DELETE FROM answers WHERE subject=?').run('p'+account);
      db.prepare('DELETE FROM private_notes WHERE actor=?').run(account);
      db.prepare(`UPDATE decisions SET reason='Former reviewer' WHERE (entry,revision) IN
        (SELECT entry,revision FROM hour_history WHERE actor=?)`).run(account);
      for(const table of ['moves','requests','removals','resets','email_codes']){
        db.prepare('DELETE FROM '+table+' WHERE account=?').run(account);
      }
      db.prepare("UPDATE profiles SET status='removed',bio='',photo=NULL,mime=NULL,reason='',until_time=NULL WHERE account=?").run(account);
      db.prepare(`UPDATE accounts SET name='Former member',email=?,password_hash='removed',
        revision=revision+1 WHERE id=?`).run('removed:'+account,account);
      db.prepare("INSERT INTO audit(actor,action,chapter_id,target) SELECT 0,'erased',chapter_id,id FROM accounts WHERE id=?").run(account);
    }
  });
}
