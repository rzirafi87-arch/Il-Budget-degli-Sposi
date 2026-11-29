import {notFound} from 'next/navigation';
import CelebrationCreate from '@/features/events/celebrations/CelebrationCreate';
export const dynamic='force-dynamic';
export const metadata={title:'Anteprima feste',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{locale:string}>}){
 if(process.env.CELEBRATION_PREVIEW!=='1')notFound();
 const {locale}=await params;
 return <CelebrationCreate locale={locale}/>;
}
