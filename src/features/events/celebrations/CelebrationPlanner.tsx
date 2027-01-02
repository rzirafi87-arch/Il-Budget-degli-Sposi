'use client';
import {useEffect,useRef,useState} from 'react';
import {getBrowserClient} from '@/lib/supabaseBrowser';
import {celebrationChecklist,toggleCelebrationTask,celebrationInvitation,parseCelebrationPlan,type CelebrationPlan,type CelebrationType,type CelebrationLocale} from './model';
import ScenarioPicker from './ScenarioPicker';
import {getCelebrationCopy,celebrationTaskCopy} from './copy';
import {workspaceCopy} from './workspaceCopy';
import ProgrammeTemplates from './ProgrammeTemplates';
import FollowUps from './FollowUps';
import PracticalReminders from './PracticalReminders';
import EventDetails from './EventDetails';
import {editorialCopy} from './editorialCopy';
import {detailKeys,showsGifts,showsSplit} from './details';
/** 'all' is the single festa page; the others are the pages of the festa menu. */
export type PlannerView='all'|'checklist'|'accounting'|'gifts'|'invite';
type Props={eventId:string;eventType:CelebrationType;locale?:string;onDirty?:(dirty:boolean)=>void;onSaved?:()=>void;view?:PlannerView};
type Snapshot={eventId:string;eventType:CelebrationType;revision:number;plan:CelebrationPlan};
function snapshot(value:unknown,eventId:string,eventType:CelebrationType):Snapshot|null {
 if(!value||typeof value!=='object')return null;
 const data=value as Snapshot, parsed=parseCelebrationPlan(data.plan);
 return data.eventId===eventId && data.eventType===eventType && Number.isSafeInteger(data.revision)&&data.revision>=0&&parsed.ok&&parsed.plan.eventType===eventType ? {...data,plan:parsed.plan} : null;
}
export default function CelebrationPlanner({eventId,eventType,locale='it',onDirty,onSaved,view='all'}:Props){
 const all=view==='all',main=all||view==='checklist';
 const c=getCelebrationCopy(locale,eventType), generation=useRef(0), currentKey=useRef('');
 const key=`${eventType}:${eventId}`;currentKey.current=key;
 const [loaded,setLoaded]=useState<{key:string;data:Snapshot}|null>(null),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{onDirty?.(dirty);return()=>onDirty?.(false);},[dirty,onDirty]);
 useEffect(()=>{
  const ticket=++generation.current;let active=true;setLoaded(null);setDirty(false);setBusy(false);setError('');setNotice('');
  void (async()=>{
   const {data,error}=await getBrowserClient().auth.getSession();if(error||!data.session?.access_token)throw Error();
   const response=await fetch(`/api/my/celebration-plan?eventId=${encodeURIComponent(eventId)}`,{headers:{Authorization:`Bearer ${data.session.access_token}`},cache:'no-store'});
   if(!response.ok)throw Error();const result=snapshot(await response.json(),eventId,eventType);if(!result)throw Error();
   if(active&&generation.current===ticket&&currentKey.current===key)setLoaded({key,data:result});
  })().catch(()=>{if(active&&generation.current===ticket)setError('loadError');});
  return()=>{active=false;generation.current++;};
 },[eventId,eventType,key,attempt]);
 useEffect(()=>{if(!dirty)return;const guard=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard);},[dirty]);
 const record=loaded?.key===key?loaded.data:null;
 function update(patch:Partial<CelebrationPlan>){if(!record||busy)return;setLoaded({key,data:{...record,plan:{...record.plan,...patch}}});setDirty(true);setNotice('');setError('');}
 async function save(){
  if(!record||busy)return;const parsed=parseCelebrationPlan(record.plan);if(!parsed.ok){setError('invalid');return;}
  const ticket=generation.current;setBusy(true);setError('');setNotice('');
  try{
   const {data,error}=await getBrowserClient().auth.getSession();if(error||!data.session?.access_token)throw Error();
   // Check the displayed identity again after the asynchronous session read.
   if(ticket!==generation.current||currentKey.current!==key)return;
   const response=await fetch('/api/my/celebration-plan',{method:'PATCH',headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({eventId,revision:record.revision,plan:parsed.plan})});
   if(ticket!==generation.current||currentKey.current!==key)return;
   if(response.status===409){setError('conflict');return;}if(!response.ok)throw Error();
   const result=snapshot(await response.json(),eventId,eventType);if(!result||result.revision<=record.revision)throw Error();
   if(ticket!==generation.current||currentKey.current!==key)return;setLoaded({key,data:result});setDirty(false);setNotice(c.saved);onSaved?.();
  }catch{if(ticket===generation.current&&currentKey.current===key)setError('saveError');}
  finally{if(ticket===generation.current&&currentKey.current===key)setBusy(false);}
 }
 if(!record&&!all)return <div className="space-y-4">{error?<><p role="alert">{c.loadError}</p><button className="app-button app-button--primary" onClick={()=>setAttempt(n=>n+1)}>{c.retry}</button></>:<p role="status">{c.loading}</p>}</div>;
 if(!record)return <main className="mx-auto max-w-xl space-y-4 p-4"><h1>{c[eventType]}</h1>{error?<><p role="alert">{c.loadError}</p><button className="app-button app-button--primary" onClick={()=>setAttempt(n=>n+1)}>{c.retry}</button></>:<p role="status">{c.loading}</p>}</main>;
 // A menu page with nothing to show for this festa stays empty instead of showing a lone save button.
 if(view==='accounting'&&!(showsSplit(record.plan)||detailKeys[eventType]?.includes('income')||eventType==='communion'||eventType==='charity-gala'))return null;
 if(view==='gifts'&&!showsGifts(record.plan))return null;
 const plan=record.plan,invite=celebrationInvitation(plan,(['it','en','fr','es','de'].includes(locale)?locale:'it') as CelebrationLocale);
 const field=(name:'celebrantName'|'startTime'|'venue'|'address'|'replyContact'|'theme',label:string,type='text',maxLength=200)=><label className="grid gap-1">{label}<input className="w-full min-h-11 rounded-lg border p-3" type={type} maxLength={maxLength} value={plan[name]} onChange={e=>update({[name]:e.target.value})}/></label>;
 const Wrap=all?'main':'div';
 return <Wrap className={all?'mx-auto max-w-xl space-y-6 p-4 pb-24':'celebration-section min-w-0 space-y-6'}>{all&&<header><h1 className="text-3xl font-serif">{c[eventType]}</h1><p>{c.intro}</p></header>}<form className="grid gap-5" onSubmit={e=>{e.preventDefault();void save();}}><fieldset disabled={busy} className="grid min-w-0 gap-4">
 {main&&<>
 <label className="grid gap-1">{c.role}<select value={plan.role} onChange={e=>update({role:e.target.value as CelebrationPlan['role']})}>{(['celebrant','organizer'] as const).map(v=><option key={v} value={v}>{c[v]}</option>)}</select></label>
 <ScenarioPicker type={eventType} value={plan} onChange={next=>update(next)} label={c.scenario} labels={c as unknown as Record<string,string>} locale={locale}/>
 {field('celebrantName',c.name,'text',120)}
 {(eventType==='birthday'||eventType==='anniversary')&&<label className="grid gap-1">{c.age}<input type="number" min={0} max={130} step={1} value={plan.age??''} onChange={e=>update({age:e.target.value===''?null:Number(e.target.value)})}/></label>}
 <label className="grid gap-1">{c.date}<input type="date" value={plan.eventDate??''} onChange={e=>update({eventDate:e.target.value||null})}/><small>{c.dateHint}</small></label>
 {field('startTime',c.time,'time')}{field('venue',c.venue)}{field('address',c.address,'text',300)}
 <label className="grid gap-1">{c.replyBy}<input type="date" value={plan.replyBy??''} onChange={e=>update({replyBy:e.target.value||null})}/></label>
 {field('replyContact',c.replyContact)}{field('theme',c.theme,'text',120)}
 <label className="grid gap-1">{c.notes}<textarea rows={3} maxLength={4000} value={plan.privateNotes} onChange={e=>update({privateNotes:e.target.value})}/></label>
 </>}
 {view!=='invite'&&<EventDetails plan={plan} eventId={eventId} eventType={eventType} locale={locale} disabled={busy} onChange={details=>update({details})} part={all?'all':view==='checklist'?'other':view}/>}
 {main&&<>
 <ProgrammeTemplates plan={plan} eventType={eventType} locale={locale} disabled={busy} onApply={programme=>update({programme})}/>
 <section className="grid gap-3"><h2>{c.programme}</h2>{plan.programme.map((item,index)=><div key={item.id} className="grid min-w-0 gap-2 rounded-xl border p-3"><label>{c.activity} {index+1}<input maxLength={160} value={item.title} onChange={e=>update({programme:plan.programme.map(p=>p.id===item.id?{...p,title:e.target.value}:p)})}/></label><label>{c.at} {index+1}<input type="datetime-local" value={item.at} onChange={e=>update({programme:plan.programme.map(p=>p.id===item.id?{...p,at:e.target.value}:p)})}/></label><button type="button" onClick={()=>update({programme:plan.programme.filter(p=>p.id!==item.id)})}>{c.remove} {index+1}</button></div>)}<button type="button" disabled={plan.programme.length>=40} onClick={()=>update({programme:[...plan.programme,{id:crypto.randomUUID(),title:'',at:plan.eventDate?`${plan.eventDate}T${plan.startTime||'12:00'}`:''}]})}>{c.add}</button></section>
 <section className="grid gap-3"><h2>{c.checklist}</h2>{celebrationChecklist(plan,locale).map(task=><label key={task.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={task.completed} onChange={e=>update({completed:toggleCelebrationTask(plan,task.id,e.target.checked)})}/><span>{task.label??celebrationTaskCopy(locale,task.id as Parameters<typeof celebrationTaskCopy>[1],plan.scenario,eventType)}<small className="block">{task.due?new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(`${task.due}T12:00:00Z`)):task.offset===null?editorialCopy(locale).manualDate:c.noDate}</small></span></label>)}</section>
 <PracticalReminders plan={plan} locale={locale}/>
 </>}
 {(all||view==='invite')&&<section><h2>{c.invitation}</h2>{invite.ready?<><pre className="whitespace-pre-wrap break-words rounded-xl border p-4">{invite.text}</pre><button type="button" className="app-button app-button--outline min-h-11" onClick={()=>{if(!navigator.clipboard?.writeText){setNotice(workspaceCopy(locale).copyError);return;}void navigator.clipboard.writeText(invite.text).then(()=>setNotice(workspaceCopy(locale).copied),()=>setNotice(workspaceCopy(locale).copyError));}}>{workspaceCopy(locale).copy}</button></>:<p>{c.incomplete}</p>}</section>}
 {main&&<FollowUps plan={plan} locale={locale} onNotice={setNotice}/>}
 </fieldset>{error&&<p role="alert">{c[error as 'saveError'|'conflict'|'invalid']}</p>}{notice&&<p role="status">{notice}</p>}{view!=='invite'&&<div className="sticky bottom-3 rounded-xl border bg-white p-3 shadow-lg">{dirty&&<p>{c.unsaved}</p>}<button className="app-button app-button--primary w-full" disabled={busy||!dirty} type="submit">{c.save}</button></div>}</form></Wrap>;
}
