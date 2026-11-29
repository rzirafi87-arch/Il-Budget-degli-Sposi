'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {getBrowserClient} from '@/lib/supabaseBrowser';
import {getCelebrationCopy,celebrationModules} from './copy';
import type {CelebrationType} from './model';
import {EventRequestScope} from '@/lib/EventRequestScope';
// Shared modules are mounted only after the displayed event is authorized.
export default function CelebrationModule({eventId,eventType,locale,children}:{eventId:string;eventType:CelebrationType;locale:string;children:ReactNode}){
 const key=`${eventId}:${eventType}`,c=getCelebrationCopy(locale);
 const [verified,setVerified]=useState(''),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setVerified('');setFailed(false);
  void(async()=>{
   const {data,error}=await getBrowserClient().auth.getSession();if(error||!data.session?.access_token)throw Error();
   const response=await fetch(`/api/my/celebration-plan?eventId=${encodeURIComponent(eventId)}`,{headers:{Authorization:`Bearer ${data.session.access_token}`},cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error();const result=await response.json();
   if(result.eventId!==eventId||result.eventType!==eventType)throw Error();
   if(!controller.signal.aborted)setVerified(key);
  })().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
  return()=>controller.abort();
 },[eventId,eventType,key,attempt]);
 if(verified===key)return <EventRequestScope eventId={eventId}><div><nav className="mx-auto flex max-w-5xl flex-wrap gap-4 p-4"><a className="underline" href={`/${locale}/anteprima/feste?eventId=${encodeURIComponent(eventId)}&type=${eventType}`}>{c[eventType]}</a>{celebrationModules(locale,eventId,eventType).map(link=><a className="underline" key={link.href} href={link.href}>{link.label}</a>)}</nav>{children}</div></EventRequestScope>;
 return <div className="mx-auto max-w-xl p-4">{failed?<><p role="alert">{c.loadError}</p><button onClick={()=>setAttempt(n=>n+1)}>{c.retry}</button></>:<p role="status">{c.loading}</p>}</div>;
}
