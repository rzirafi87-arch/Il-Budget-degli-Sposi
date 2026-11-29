import {notFound} from 'next/navigation';
import loadModule from 'next/dynamic';
import CelebrationModule from '@/features/events/celebrations/CelebrationModule';
const modules={
 budget:loadModule(()=>import('../../../../(routes)/budget/page')),
 spese:loadModule(()=>import('../../../../(routes)/spese/page')),
 invitati:loadModule(()=>import('../../../../(routes)/invitati/page')),
 fornitori:loadModule(()=>import('../../../../(routes)/fornitori/page')),
 location:loadModule(()=>import('../../../../(routes)/location/page')),
};

export const dynamic='force-dynamic';
export const metadata={title:'Anteprima feste',robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{locale:string;module:string}>;searchParams:Promise<{eventId?:string;type?:string}>}){
 if(process.env.CELEBRATION_PREVIEW!=='1')notFound();
 const {locale,module}=await params,{eventId,type}=await searchParams;
 if(!Object.hasOwn(modules,module)||!eventId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)||(type!=='birthday'&&type!=='fifty'))notFound();
 const Content=modules[module as keyof typeof modules];
 return <CelebrationModule eventId={eventId} eventType={type} locale={locale}><Content/></CelebrationModule>;
}

