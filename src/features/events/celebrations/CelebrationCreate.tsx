'use client';
import {useRef,useState} from 'react';
import {getBrowserClient} from '@/lib/supabaseBrowser';
import {emptyCelebrationPlan,type CelebrationType} from './model';
import {getCelebrationCopy} from './copy';
import {useRouter} from 'next/navigation';

export default function CelebrationCreate({locale}:{locale:string}){
 const c=getCelebrationCopy(locale),router=useRouter();
 const [type,setType]=useState<CelebrationType>('birthday'),[name,setName]=useState(''),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false),[locked,setLocked]=useState(false);
 const attempt=useRef<{eventId:string;language:string;name:string;plan:ReturnType<typeof emptyCelebrationPlan>}|null>(null);
 async function create(){
  if(busy||!name.trim())return;setBusy(true);setFailed(false);
  try{
   const {data,error}=await getBrowserClient().auth.getSession();if(error||!data.session?.access_token)throw Error();
   // Retain the exact request on an ambiguous network failure: retry never creates a second event.
   if(!attempt.current)attempt.current={eventId:crypto.randomUUID(),language:['it','en','fr','es','de'].includes(locale)?locale:'it',name:name.trim(),plan:emptyCelebrationPlan(type)};
   setLocked(true);const body=attempt.current;
   const response=await fetch('/api/my/celebration-create',{method:'POST',headers:{Authorization:`Bearer ${data.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(!response.ok)throw Error();const result=await response.json();
   if(result.eventId!==body.eventId||result.eventType!==body.plan.eventType)throw Error();
   router.replace(`/${body.language}/anteprima/feste?eventId=${encodeURIComponent(result.eventId)}&type=${result.eventType}`);
  }catch{setFailed(true);}finally{setBusy(false);}
 }
 return <main className="mx-auto max-w-xl space-y-5 p-4"><h1 className="text-3xl font-serif">{c.intro}</h1><form className="grid gap-4" onSubmit={e=>{e.preventDefault();void create();}}>
 <fieldset disabled={busy||locked} className="grid gap-4"><label className="grid gap-1">{c.celebrationType}<select value={type} onChange={e=>setType(e.target.value as CelebrationType)}><option value="birthday">{c.birthday}</option><option value="fifty">{c.fifty}</option></select></label>
 <label className="grid gap-1">{c.eventName}<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} className="min-h-11 rounded-lg border p-3"/></label></fieldset>
 {failed&&<p role="alert">{c.createError}</p>}<button className="app-button app-button--primary" disabled={busy||!name.trim()}>{locked?c.retryCreate:c.create}</button>
 </form></main>;
}
