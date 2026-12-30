/** Reproducible SQL drill using synthetic data in a disposable in-memory PostgreSQL
 * WASM instance. Run with CELEBRATION_PGLITE_MODULE pointing to an installed
 * @electric-sql/pglite 0.6.1 dist/index.js (installed in scratch, not app dependencies). No network/database credentials are used.
 * This is not Supabase schema parity, pgTAP or multi-connection concurrency QA.
 */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
if (!process.env.CELEBRATION_PGLITE_MODULE) throw Error('Set CELEBRATION_PGLITE_MODULE to the scratch PGlite module');
const { PGlite } = await import(pathToFileURL(process.env.CELEBRATION_PGLITE_MODULE).href);
const db = new PGlite();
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
 // Creation runs in the same disposable database; schema fixture is deliberately minimal.
 await db.exec("alter table public.events add column public_id text unique, add column country text, add column language text, add column name text");
 await db.exec(await readFile(new URL('../../supabase/migrations/20261215153635_celebration_preview_create.sql',import.meta.url),'utf8'));
 const createFn='public.create_celebration_preview(uuid,uuid,text,text,text,jsonb)';
 for (const role of ['anon','authenticated']) {
  assert.equal((await db.query('select has_function_privilege($1,$2,\'EXECUTE\') ok',[role,createFn])).rows[0].ok,false);checks++;
 }
 assert.equal((await db.query('select has_function_privilege(\'service_role\',$1,\'EXECUTE\') ok',[createFn])).rows[0].ok,true);checks++;
 const created='44444444-4444-4444-8444-444444444444';
 async function create(id,who,p=plan,country='IT',language='it') {
  return (await db.query('select public.create_celebration_preview($1,$2,$3,$4,$5,$6::jsonb) id',[id,who,'synthetic_'+id.replace(/-/g,''),country,language,JSON.stringify(p)])).rows[0].id;
 }
 assert.equal(await create(created,actor),created);checks++;
 assert.equal(await create(created,actor),created);checks++;
 assert.equal((await db.query('select count(*)::integer n from public.events where id=$1',[created])).rows[0].n,1);checks++;
 assert.equal((await db.query('select revision from public.celebration_party_plans where event_id=$1',[created])).rows[0].revision,1);checks++;
 await rejected(()=>create(created,stranger),'EVENT_UNAVAILABLE');checks++;
 await rejected(()=>create(created,actor,{...plan,theme:'changed'}),'CELEBRATION_CREATE_CONFLICT');checks++;
 await rejected(()=>create(created,actor,plan,'FR'),'CELEBRATION_CREATE_CONFLICT');checks++;
 await rejected(()=>create(created,actor,{...plan,eventType:'wedding'}),'INVALID_CELEBRATION_PLAN');checks++;
 await rejected(()=>create(created,null),'AUTHENTICATION_REQUIRED');checks++;
 // A failed plan insert must roll back the newly inserted parent event as well.
 await db.exec("alter table public.celebration_party_plans add constraint synthetic_create_guard check (plan->>'theme' is distinct from 'rollback')");
 const rolledBack='55555555-5555-4555-8555-555555555555';
 await rejected(()=>create(rolledBack,actor,{...plan,theme:'rollback'}),'synthetic_create_guard');checks++;
 assert.equal((await db.query('select count(*)::integer n from public.events where id=$1',[rolledBack])).rows[0].n,0);checks++;
 assert.equal((await db.query('select count(*)::integer n from public.celebration_party_plans where event_id=$1',[rolledBack])).rows[0].n,0);checks++;
 // Existing deposits remain identical after creating an unrelated party.
 assert.deepEqual((await db.query('select paid_amount,committed_amount from public.expenses order by event_id')).rows.map(r=>[Number(r.paid_amount),Number(r.committed_amount)]),[[25,100],[50,200]]);checks++;
 // Extend the same disposable fixture after the original birthday/fifty assertions.
 await db.exec("create table public.celebration_workspace_requests(event_id uuid,request_id uuid,actor_id uuid,revision integer,command jsonb,result jsonb)");
 await db.exec(await readFile(new URL('../../supabase/migrations/20261221090000_prewedding_celebration_support.sql',import.meta.url),'utf8'));
 for (const [index,kind] of ['bachelor-party','bachelorette-party'].entries()) {
  const id=`99210000-0000-4000-8000-00000000000${index+1}`;
  const p={...plan,eventType:kind,role:'organizer',scenario:'weekend',programme:[{id:'return',title:'Rientro',at:'2027-03-03T16:30'}]};
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await save(id,actor,1,{...p,role:'celebrant'}),2);checks++;
  await rejected(()=>save(id,stranger,2,p),'EVENT_UNAVAILABLE');checks++;
  await rejected(()=>save(id,actor,2,{...p,age:30}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,scenario:'home'}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,eventType:kind==='bachelor-party'?'bachelorette-party':'bachelor-party'}),'EVENT_UNAVAILABLE');checks++;
  assert.equal((await db.query('select revision from public.celebration_party_plans where event_id=$1',[id])).rows[0].revision,2);checks++;
 }
 await db.exec(await readFile(new URL('../../supabase/migrations/20261223190000_ceremony_celebration_support.sql',import.meta.url),'utf8'));
 for (const [index,[kind,scenario,wrong]] of [['graduation','toast','home'],['communion','restaurant','hall'],['confirmation','lunch','restaurant']].entries()) {
  const id=`99230000-0000-4000-8000-00000000000${index+1}`;
  const p={...plan,eventType:kind,role:'organizer',scenario,celebrantName:'Synthetic'};
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await save(id,actor,1,{...p,role:'celebrant'}),2);checks++;
  await rejected(()=>save(id,stranger,2,p),'EVENT_UNAVAILABLE');checks++;
  await rejected(()=>save(id,actor,2,{...p,age:8}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,scenario:wrong}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,eventType:'birthday',scenario:'home'}),'EVENT_UNAVAILABLE');checks++;
 }
 await db.exec(await readFile(new URL('../../supabase/migrations/20261226150000_anniversary_celebration_support.sql',import.meta.url),'utf8'));
 for (const [index,[role,scenario,age]] of [['celebrant','dinner',25],['organizer','vows',null]].entries()) {
  const id=`99261000-0000-4000-8000-00000000000${index+1}`;
  const p={...plan,eventType:'anniversary',role,scenario,age,celebrantName:'Synthetic couple'};
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal((await db.query('select name from public.events where id=$1',[id])).rows[0].name,'Anniversario di matrimonio');checks++;
  assert.equal(await save(id,actor,1,{...p,scenario:'family'}),2);checks++;
  await rejected(()=>save(id,stranger,2,p),'EVENT_UNAVAILABLE');checks++;
  await rejected(()=>save(id,actor,2,{...p,scenario:'weekend'}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,age:200}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,eventType:'birthday',scenario:'home'}),'EVENT_UNAVAILABLE');checks++;
 }
 await db.exec(await readFile(new URL('../../supabase/migrations/20261226190000_new_event_types_celebration_support.sql',import.meta.url),'utf8'));
 for (const [index,[kind,scenario,other,name]] of [['gender-reveal','home','day-out',"Gender reveal"],['baby-shower','home','lunch',"Baby shower"],['retirement','aperitif','dinner',"Festa di pensionamento"],['engagement-party','home','dinner',"Festa di fidanzamento"],['proposal','home','dinner',"Proposta di matrimonio"],['corporate','day-out','hall',"Evento aziendale"],['bar-mitzvah','ceremony','lunch',"Bar/Bat Mitzvah"],['quinceanera','family','ceremony',"Quinceañera"],['charity-gala','aperitif','dinner',"Evento culturale, benefico o gala"]].entries()) {
  const id=`99262000-0000-4000-8000-0000000000${String(index+1).padStart(2,'0')}`;
  const p={...plan,eventType:kind,role:'organizer',scenario,celebrantName:'Synthetic'};
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal((await db.query('select name from public.events where id=$1',[id])).rows[0].name,name);checks++;
  assert.equal(await save(id,actor,1,{...p,scenario:other,role:'celebrant'}),2);checks++;
  await rejected(()=>save(id,stranger,2,p),'EVENT_UNAVAILABLE');checks++;
  await rejected(()=>save(id,actor,2,{...p,scenario:'vows'}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,actor,2,{...p,eventType:'birthday',scenario:'home'}),'EVENT_UNAVAILABLE');checks++;
 }
 // Organised events (20261227120000), applied after the editorial and details migrations.
 for (const file of ['20261226220000_editorial_celebration_checklists.sql','20261227090000_celebration_event_details.sql','20261227120000_organized_events_celebration_support.sql','20261228220000_friends_trip_split_expenses.sql','20261229000000_split_expenses_all_celebrations.sql']) await db.exec(await readFile(new URL(`../../supabase/migrations/${file}`,import.meta.url),'utf8'));
 for (const [index,[kind,scenario,other,name]] of [['club-night','hall','aperitif','Festa in discoteca'],['concert','day-out','hall','Concerto'],['fair','hall','weekend','Fiera'],['historical-reenactment','day-out','dinner','Rievocazione storica'],['municipal-event','ceremony','hall','Evento del Comune'],['food-festival','day-out','weekend','Sagra'],['friends-trip','weekend','family','Viaggio con gli amici']].entries()) {
  const id=`99271200-0000-4000-8000-0000000000${String(index+1).padStart(2,'0')}`;
  const p={...plan,eventType:kind,role:'organizer',scenario,celebrantName:'Synthetic'};
  assert.equal(await create(id,actor,p),id);checks++;
  assert.equal((await db.query('select name from public.events where id=$1',[id])).rows[0].name,name);checks++;
  assert.equal(await save(id,actor,1,{...p,scenario:other,role:'celebrant'}),2);checks++;
  await rejected(()=>save(id,actor,2,{...p,scenario:'vows'}),'INVALID_CELEBRATION_PLAN');checks++;
  await rejected(()=>save(id,stranger,2,p),'EVENT_UNAVAILABLE');checks++;
  if (kind==='club-night') {
   assert.equal(await save(id,actor,2,{...p,details:{booking:{url:'https://example.com/prenota',note:'Tavoli fino alle 23'}}}),3);checks++;
   assert.equal(await save(id,actor,3,{...p,details:{booking:{url:'',note:''}}}),4);checks++;
   for (const bad of [{url:'javascript:alert(1)',note:''},{url:'ftp://example.com',note:''},{url:'https://example.com',note:'x'.repeat(301)},{url:'https://example.com'},{url:'https://example.com',note:'',price:10}])
    { await rejected(()=>save(id,actor,4,{...p,details:{booking:bad}}),'INVALID_CELEBRATION_PLAN');checks++; }
  } else { await rejected(()=>save(id,actor,2,{...p,details:{booking:{url:'',note:''}}}),'INVALID_CELEBRATION_PLAN');checks++; }
  if (kind==='friends-trip') {
   const split={people:[{id:'a1',name:'Anna'},{id:'b2',name:'Bruno'}],expenses:[{id:'e1',description:'Casa',amount:200,paidBy:'a1',among:[],date:'2027-07-01'}],transfers:[{id:'t1',from:'b2',to:'a1',amount:100,date:null}]};
   assert.equal(await save(id,actor,2,{...p,details:{split}}),3);checks++;
   await rejected(()=>save(id,actor,3,{...p,details:{split:{...split,expenses:[{...split.expenses[0],paidBy:'zz'}]}}}),'INVALID_CELEBRATION_PLAN');checks++;
   await rejected(()=>save(id,actor,3,{...p,details:{split:{...split,transfers:[{...split.transfers[0],to:'b2'}]}}}),'INVALID_CELEBRATION_PLAN');checks++;
  }
 }
 // Anniversary rules survive the replacement.
 await rejected(()=>save('99261000-0000-4000-8000-000000000001',actor,2,{...plan,eventType:'anniversary',scenario:'weekend',celebrantName:'Synthetic couple'}),'INVALID_CELEBRATION_PLAN');checks++;
 // Ceremony rules survive the replacement: no age, no anniversary formats.
 await rejected(()=>save('99230000-0000-4000-8000-000000000001',actor,2,{...plan,eventType:'graduation',role:'organizer',scenario:'toast',celebrantName:'Synthetic',age:8}),'INVALID_CELEBRATION_PLAN');checks++;
 await rejected(()=>save('99230000-0000-4000-8000-000000000002',actor,2,{...plan,eventType:'communion',role:'organizer',scenario:'vows',celebrantName:'Synthetic'}),'INVALID_CELEBRATION_PLAN');checks++;
 // Pre-wedding rules survive the replacement.
 await rejected(()=>save('99210000-0000-4000-8000-000000000001',actor,2,{...plan,eventType:'bachelor-party',scenario:'toast'}),'INVALID_CELEBRATION_PLAN');checks++;
 // Several ways of celebrating (20261230170000): extra scenarios valid for the type, distinct, never the main one.
 await db.exec(await readFile(new URL('../../supabase/migrations/20261230170000_celebration_more_scenarios.sql',import.meta.url),'utf8'));
 {
  const id='99230000-0000-4000-8000-000000000001';
  const p={...plan,eventType:'graduation',role:'organizer',scenario:'toast',celebrantName:'Synthetic'};
  const version=(await db.query('select revision from public.celebration_party_plans where event_id=$1',[id])).rows[0]?.revision;
  const current=typeof version==='number'?version:Number(version);
  assert.equal(await save(id,actor,current,{...p,moreScenarios:['dinner','hall']}),current+1);checks++;
  for (const bad of [['toast'],['dinner','dinner'],['weekend'],[],'dinner',['dinner','hall','undecided']])
   { await rejected(()=>save(id,actor,current+1,{...p,moreScenarios:bad}),'INVALID_CELEBRATION_PLAN');checks++; }
  await rejected(()=>save(id,actor,current+1,{...p,scenario:'undecided',moreScenarios:['dinner']}),'INVALID_CELEBRATION_PLAN');checks++;
  assert.equal(await save(id,actor,current+1,p),current+2);checks++;
 }
 assert.equal(await save(created,actor,1,{...plan,theme:'still birthday'}),2);checks++;
 assert.equal(await save(b,actor,2,{...plan,eventType:'fifty',age:50}),3);checks++;
 console.log(JSON.stringify({checks,status:'PASS_SYNTHETIC_POSTGRES_WASM',limits:['not_supabase_schema_parity','not_multiconnection_concurrency','not_remote_or_production_apply']}));
}catch(error){console.error(JSON.stringify({status:'FAIL',message:error.message,code:error.code,position:error.position}));process.exitCode=1;}finally{await db.close();}
