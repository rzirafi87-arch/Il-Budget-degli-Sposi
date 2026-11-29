import {NextRequest,NextResponse} from 'next/server';
import {requireUser,authErrorResponse} from '@/lib/apiAuth';
import {getServiceClient} from '@/lib/supabaseServer';
import {generatePublicId} from '@/lib/publicId';
import {CURRENT_EVENT_COOKIE} from '@/lib/currentEvent';
import {parseCelebrationPlan} from '@/features/events/celebrations/model';

export const runtime='nodejs';
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 if(process.env.CELEBRATION_PREVIEW!=='1')return json({error:'NOT_FOUND'},404);
 try{
  const {userId}=await requireUser(req);
  const raw=await req.text();
  if(new TextEncoder().encode(raw).length>50000)return json({error:'PAYLOAD_TOO_LARGE'},413);
  let body:unknown;try{body=JSON.parse(raw);}catch{return json({error:'INVALID_JSON'},400);}
  if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'INVALID_REQUEST'},400);
  const input=body as Record<string,unknown>;
  if(Object.keys(input).sort().join(',')!=='eventId,language,name,plan'
   ||typeof input.eventId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.eventId)
   ||typeof input.name!=='string'||!input.name.trim()||input.name.length>120||/[\x00-\x1f\x7f]/.test(input.name)
   ||typeof input.language!=='string'||!['it','en','fr','es','de'].includes(input.language))return json({error:'INVALID_REQUEST'},400);
  const parsed=parseCelebrationPlan(input.plan);if(!parsed.ok)return json({error:parsed.error},400);
  const {data,error}=await getServiceClient().rpc('create_celebration',{
   p_event_id:input.eventId,p_actor_id:userId,p_public_id:generatePublicId(),p_name:input.name,p_language:input.language,p_plan:parsed.plan,
  });
  if(error)return json({error:'CELEBRATION_CREATE_FAILED'},error.code==='42501'?403:error.code==='40001'?409:503);
  if(data!==input.eventId)return json({error:'CELEBRATION_CREATE_FAILED'},503);
  const response=json({eventId:data,eventType:parsed.plan.eventType});
  response.cookies.set(CURRENT_EVENT_COOKIE,data,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:31536000});
  return response;
 }catch(error){return authErrorResponse(error)??json({error:'CELEBRATION_CREATE_FAILED'},503);}
}
