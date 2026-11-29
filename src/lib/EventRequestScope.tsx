'use client';
import {createContext,useCallback,useContext,type ReactNode} from 'react';

const EventRequestContext=createContext<string|null>(null);
export function EventRequestScope({eventId,children}:{eventId:string;children:ReactNode}){
 return <EventRequestContext.Provider value={eventId}>{children}</EventRequestContext.Provider>;
}

/** Bind private requests to the displayed event without trusting it as authority. */
export function useEventFetch():typeof fetch{
 const eventId=useContext(EventRequestContext);
 return useCallback<typeof fetch>((input,init)=>{
  const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,window.location.origin);
  if(!eventId||url.origin!==window.location.origin||!url.pathname.startsWith('/api/'))return fetch(input,init);
  const headers=new Headers(typeof Request!=='undefined'&&input instanceof Request?input.headers:undefined);
  new Headers(init?.headers).forEach((value,key)=>headers.set(key,value));
  headers.set('X-Expected-Event-Id',eventId);
  return fetch(input,{...init,headers});
 },[eventId]);
}
