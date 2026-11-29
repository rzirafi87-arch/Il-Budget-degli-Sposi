/** @jest-environment node */
const mockCookie=jest.fn(),mockRpc=jest.fn(),mockUser=jest.fn();
jest.mock('next/server',()=>({NextResponse:{json:(body:unknown,init?:{status?:number})=>({status:init?.status??200,json:async()=>body,cookies:{set:mockCookie}})}}));
jest.mock('@/lib/apiAuth',()=>({requireUser:()=>mockUser(),authErrorResponse:()=>({status:401})}));
jest.mock('@/lib/supabaseServer',()=>({getServiceClient:()=>({rpc:mockRpc})}));
jest.mock('@/lib/currentEvent',()=>({CURRENT_EVENT_COOKIE:'app-current-event'}));
import {POST} from './route';
import {emptyCelebrationPlan} from '@/features/events/celebrations/model';
import type {NextRequest} from 'next/server';
const id='11111111-1111-4111-8111-111111111111';
const input=()=>({eventId:id,language:'it',name:'Festa',plan:emptyCelebrationPlan('birthday')});
const request=(body:unknown=input())=>({text:async()=>JSON.stringify(body)}) as NextRequest;
const flag=process.env.CELEBRATION_PREVIEW;
beforeEach(()=>{jest.clearAllMocks();process.env.CELEBRATION_PREVIEW='1';mockUser.mockResolvedValue({userId:'server-actor'});mockRpc.mockResolvedValue({data:id,error:null});});
afterAll(()=>{if(flag===undefined)delete process.env.CELEBRATION_PREVIEW;else process.env.CELEBRATION_PREVIEW=flag;});
it('gates before authentication or any write',async()=>{delete process.env.CELEBRATION_PREVIEW;expect((await POST(request())).status).toBe(404);expect(mockUser).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();});
it('requires authentication',async()=>{mockUser.mockRejectedValue(Error());expect((await POST(request())).status).toBe(401);expect(mockRpc).not.toHaveBeenCalled();});
it.each(['birthday','fifty'] as const)('creates %s atomically with the server actor and selects only after success',async type=>{
 const body={...input(),plan:emptyCelebrationPlan(type)};expect((await POST(request(body))).status).toBe(200);
 expect(mockRpc).toHaveBeenCalledWith('create_celebration',expect.objectContaining({p_event_id:id,p_actor_id:'server-actor',p_plan:body.plan}));
 expect(mockCookie).toHaveBeenCalledWith('app-current-event',id,expect.objectContaining({httpOnly:true}));
});
it.each([{eventId:'foreign'},{actorId:'foreign'},{name:''},{language:'xx'},{plan:{eventType:'wedding'}}])('rejects invalid or extra fields %j',async patch=>{
 expect((await POST(request({...input(),...patch}))).status).toBe(400);expect(mockRpc).not.toHaveBeenCalled();expect(mockCookie).not.toHaveBeenCalled();
});
it.each([['42501',403],['40001',409],['XX000',503]])('maps %s without leaking backend details or switching selection',async(code,status)=>{
 mockRpc.mockResolvedValue({data:null,error:{code,message:'secret-value'}});const response=await POST(request());expect(response.status).toBe(status);expect(JSON.stringify(await response.json())).not.toContain('secret-value');expect(mockCookie).not.toHaveBeenCalled();
});
it('fails closed on a mismatched transaction result',async()=>{mockRpc.mockResolvedValue({data:'other',error:null});expect((await POST(request())).status).toBe(503);expect(mockCookie).not.toHaveBeenCalled();});
it('rejects malformed and oversized payloads',async()=>{
 for(const [raw,status] of [['{',400],['x'.repeat(50001),413]] as const)expect((await POST({text:async()=>raw} as NextRequest)).status).toBe(status);
 expect(mockRpc).not.toHaveBeenCalled();
});
