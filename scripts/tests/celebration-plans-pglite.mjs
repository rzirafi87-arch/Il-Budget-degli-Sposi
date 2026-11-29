/** Reproducible SQL drill using synthetic data in a disposable disk-backed PostgreSQL
 * WASM instance. Run with CELEBRATION_PGLITE_MODULE pointing to an installed
 * @electric-sql/pglite 0.6.1 dist/index.js (installed in scratch, not app dependencies). No network/database credentials are used.
 * This is not Supabase schema parity, pgTAP or multi-connection concurrency QA.
 */
import { readFile,mkdtemp,rm } from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep,basename} from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
if (!process.env.CELEBRATION_PGLITE_MODULE) throw Error('Set CELEBRATION_PGLITE_MODULE to the scratch PGlite module');
const { PGlite } = await import(pathToFileURL(process.env.CELEBRATION_PGLITE_MODULE).href);
const temporaryRoot=resolve(tmpdir());
const dataDir=await mkdtemp(join(temporaryRoot,'celebration-drill-'));
let db = new PGlite(dataDir);
const a='11111111-1111-1111-1111-111111111111', b='22222222-2222-2222-2222-222222222222', c='33333333-3333-3333-3333-333333333333';
const actor='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', stranger='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const plan={version:1,eventType:'birthday',role:'celebrant',scenario:'home',celebrantName:'Synthetic',age:null,eventDate:'2027-03-01',startTime:'18:00',venue:'',address:'',replyBy:null,replyContact:'',theme:'',privateNotes:'synthetic note',programme:[],completed:{}};
const fn= 'public.save_celebration_party_plan(uuid,uuid,integer,jsonb)';
async function save(id,who,revision,p){ return (await db.query('select public.save_celebration_party_plan($1,$2,$3,$4::jsonb) as rev',[id,who,revision,JSON.stringify(p)])).rows[0].rev; }
async function rejected(call,expected){await assert.rejects(call,e=>e.message.includes(expected));}
let checks=0;
try {
 await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema private;
 create table public.events(id uuid primary key,event_type text,event_date date,owner_id uuid);
 create table public.event_members(event_id uuid,user_id uuid,status text);
 create table public.expenses(event_id uuid,paid_amount numeric,committed_amount numeric);
 create function private.event_access_role_for_actor(eid uuid,actor uuid) returns text language sql as 'select case when exists(select 1 from public.events where id=eid and owner_id=actor) then ''owner'' when exists(select 1 from public.event_members where event_id=eid and user_id=actor and status=''active'') then ''partner'' else null end';`);
 await db.query('insert into public.events values ($1,\'birthday\',null,$4),($2,\'fifty\',null,$4),($3,\'wedding\',null,$4)',[a,b,c,actor]);
 await db.query('insert into public.expenses values ($1,25,100),($2,50,200)',[a,b]);
 await db.exec(await readFile(new URL('../../supabase/migrations/20261129084925_celebration_party_plans.sql',import.meta.url),'utf8'));
 for(const role of ['anon','authenticated']){
  assert.equal((await db.query('select has_function_privilege($1,$2,\'EXECUTE\') ok',[role,fn])).rows[0].ok,false);
  assert.equal((await db.query('select has_table_privilege($1,\'public.celebration_party_plans\',\'SELECT\') ok',[role])).rows[0].ok,false);checks+=2;
 }
 assert.equal((await db.query('select has_function_privilege(\'service_role\',$1,\'EXECUTE\') ok',[fn])).rows[0].ok,true);checks++;
 assert.equal((await db.query("select relrowsecurity ok from pg_class where oid='public.celebration_party_plans'::regclass")).rows[0].ok,true);checks++;
 assert.equal(await save(a,actor,0,plan),1);checks++;
 assert.equal(await save(a,actor,0,plan),1);checks++;
 await rejected(()=>save(a,actor,0,{...plan,theme:'stale'}),'CELEBRATION_PLAN_CONFLICT');checks++;
 await rejected(()=>save(a,stranger,1,plan),'EVENT_UNAVAILABLE');checks++;
 await rejected(()=>save(c,actor,0,plan),'EVENT_UNAVAILABLE');checks++;
 await rejected(()=>save(b,actor,0,plan),'EVENT_UNAVAILABLE');checks++;
 for(const bad of [{...plan,eventDate:'2027-02-30'},{...plan,replyBy:'2027-03-02'},{...plan,actorId:actor},{...plan,age:0.5},{...plan,programme:[{id:'x',title:'test',at:'2027-03-01T18:00'},{id:'x',title:'test',at:'2027-03-01T19:00'}]},{...plan,completed:{unknown:true}},{...plan,programme:[{id:'x',title:'test',at:'2027-02-28T18:00'}]}]){await rejected(()=>save(a,actor,1,bad),'INVALID_CELEBRATION_PLAN');checks++;}
 assert.equal(await save(b,actor,0,{...plan,eventType:'fifty',age:50}),1);checks++;
 assert.equal(await save(a,actor,1,{...plan,eventDate:'2027-03-02',completed:{prepare:true}}),2);checks++;
 const rows=(await db.query('select event_id,paid_amount,committed_amount from public.expenses order by event_id')).rows;
 assert.deepEqual(rows.map(r=>[r.event_id,Number(r.paid_amount),Number(r.committed_amount)]),[[a,25,100],[b,50,200]]);checks++;
 assert.equal((await db.query('select event_date::text d from public.events where id=$1',[a])).rows[0].d,'2027-03-02');checks++;
 assert.equal((await db.query('select revision r from public.celebration_party_plans where event_id=$1',[b])).rows[0].r,1);checks++;
 await db.query('insert into public.event_members values ($1,$2,\'active\')',[a,stranger]);
 assert.equal(await save(a,stranger,2,{...plan,eventDate:'2027-03-03'}),3);checks++;
 await db.query('update public.event_members set status=\'revoked\' where user_id=$1',[stranger]);
 await rejected(()=>save(a,stranger,3,plan),'EVENT_UNAVAILABLE');checks++;
 // A failure in the event-date update rolls back the earlier plan/revision write.
 await db.exec("alter table public.events add constraint synthetic_date_guard check (event_date is distinct from date '2027-04-01')");
 await rejected(()=>save(a,actor,3,{...plan,eventDate:'2027-04-01'}),'synthetic_date_guard');checks++;
 assert.equal((await db.query('select revision r from public.celebration_party_plans where event_id=$1',[a])).rows[0].r,3);checks++;
 assert.equal((await db.query('select event_date::text d from public.events where id=$1',[a])).rows[0].d,'2027-03-03');checks++;
 // Legacy aliases normalize to the same supported type; an explicit draft date is nullable.
 await db.query('update public.events set event_type=\'FIFTY\' where id=$1',[b]);
 assert.equal(await save(b,actor,1,{...plan,eventType:'fifty',age:50,eventDate:null}),2);checks++;
 assert.equal((await db.query('select event_date d from public.events where id=$1',[b])).rows[0].d,null);checks++;
 await db.query('update public.events set event_type=\'BIRTHDAY\' where id=$1',[a]);
 assert.equal(await save(a,actor,3,plan),4);checks++;
 // Parent cascade must remove only the target plan; no revision trigger touches deleted parents.
 await db.query('delete from public.events where id=$1',[a]);
 assert.equal((await db.query('select count(*)::integer n from public.celebration_party_plans')).rows[0].n,1);checks++;
 // Creation is a separate transaction: retries must not duplicate or overwrite.
 await db.exec('alter table public.events add column public_id text unique, add column name text, add column language text');
 await db.exec(await readFile(new URL('../../supabase/migrations/20261129120000_create_celebration.sql',import.meta.url),'utf8'));
 const created='44444444-4444-4444-8444-444444444444';
 const createFn='public.create_celebration(uuid,uuid,text,text,text,jsonb)';
 const create=async(who=actor,p=plan,name='Synthetic birthday')=>(await db.query('select public.create_celebration($1,$2,$3,$4,$5,$6::jsonb) id',[created,who,'synthetic-public-id',name,'it',JSON.stringify(p)])).rows[0].id;
 for(const role of ['anon','authenticated']){assert.equal((await db.query("select has_function_privilege($1,$2,'EXECUTE') ok",[role,createFn])).rows[0].ok,false);checks++;}
 assert.equal(await create(),created);checks++;
 assert.equal(await create(),created);checks++;
 assert.equal((await db.query('select count(*)::integer n from public.events where id=$1',[created])).rows[0].n,1);checks++;
 assert.deepEqual((await db.query('select revision,plan from public.celebration_party_plans where event_id=$1',[created])).rows[0],{revision:1,plan});checks++;
 await rejected(()=>create(stranger),'EVENT_UNAVAILABLE');checks++;
 await rejected(()=>create(actor,{...plan,theme:'retry changed'}),'CELEBRATION_CREATE_CONFLICT');checks++;
 await rejected(()=>create(actor,plan,'Changed name'),'CELEBRATION_CREATE_CONFLICT');checks++;
 // An error after the event INSERT must leave neither event nor plan behind.
 await db.exec("create function public.synthetic_create_guard() returns trigger language plpgsql as $$begin if new.plan->>'theme'='reject-after-insert' then raise exception 'SYNTHETIC_CREATE_FAILURE';end if;return new;end $$; create trigger synthetic_create_guard before insert on public.celebration_party_plans for each row execute function public.synthetic_create_guard()");
 const failed='55555555-5555-4555-8555-555555555555';
 await rejected(()=>db.query('select public.create_celebration($1,$2,$3,$4,$5,$6::jsonb)',[failed,actor,'synthetic-failure','Synthetic failure','it',JSON.stringify({...plan,theme:'reject-after-insert'})]),'SYNTHETIC_CREATE_FAILURE');checks++;
 assert.equal((await db.query('select count(*)::integer n from public.events where id=$1',[failed])).rows[0].n,0);checks++;
 assert.equal((await db.query('select count(*)::integer n from public.celebration_party_plans where event_id=$1',[failed])).rows[0].n,0);checks++;
 assert.equal(await save(created,actor,1,{...plan,theme:'edited after creation'}),2);checks++;
 await rejected(()=>create(),'CELEBRATION_CREATE_CONFLICT');checks++;
 assert.equal((await db.query('select revision r from public.celebration_party_plans where event_id=$1',[b])).rows[0].r,2);checks++;
 // Close and reopen the disk-backed instance: an in-memory SELECT alone is not a restart test.
 await db.close();db=new PGlite(dataDir);
 assert.deepEqual((await db.query('select revision,plan from public.celebration_party_plans where event_id=$1',[created])).rows[0],{revision:2,plan:{...plan,theme:'edited after creation'}});checks++;
 assert.equal((await db.query('select event_type t from public.events where id=$1',[created])).rows[0].t,'birthday');checks++;
 assert.equal((await db.query('select revision r from public.celebration_party_plans where event_id=$1',[b])).rows[0].r,2);checks++;
 assert.deepEqual((await db.query('select paid_amount,committed_amount from public.expenses order by event_id')).rows.map(r=>[Number(r.paid_amount),Number(r.committed_amount)]),[[25,100],[50,200]]);checks++;
 console.log(JSON.stringify({checks,status:'PASS_SYNTHETIC_POSTGRES_WASM',limits:['not_supabase_schema_parity','not_multiconnection_concurrency','not_remote_or_production_apply']}));
}catch(error){console.error(JSON.stringify({status:'FAIL',message:error.message,code:error.code,position:error.position}));process.exitCode=1;}finally{
 await db.close();
 if(!resolve(dataDir).startsWith(temporaryRoot+sep)||!basename(dataDir).startsWith('celebration-drill-'))throw Error('Unsafe cleanup path');
 await rm(dataDir,{recursive:true,force:true});
}
