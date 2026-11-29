/** @jest-environment node */
jest.mock('next/server',()=>({NextResponse:{json:(body:unknown,init?:{status?:number})=>({status:init?.status??200,json:async()=>body})}}));
const mockEvent=jest.fn(),mockUpdate=jest.fn(),mockFrom=jest.fn();
jest.mock('@/lib/currentEvent',()=>({...jest.requireActual('@/lib/currentEvent'),requireServerCurrentEvent:(...args:unknown[])=>mockEvent(...args)}));
jest.mock('@/lib/apiAuth',()=>({requireUser:async()=>({userId:'actor'}),authErrorResponse:()=>null}));
jest.mock('@/lib/supabaseServer',()=>({getServiceClient:()=>({from:mockFrom})}));
import {PATCH} from './route';
import {ExpectedEventError} from '@/lib/currentEvent';
import type {NextRequest} from 'next/server';
const request={json:async()=>({status:'approved'})} as NextRequest;
beforeEach(()=>{jest.clearAllMocks();const chain={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),maybeSingle:async()=>({data:{id:'expense',committed_amount:1000},error:null}),update:mockUpdate};mockUpdate.mockReturnValue({eq:()=>({eq:async()=>({error:null})})});mockFrom.mockReturnValue(chain);});
it.each(['birthday','fifty'])('approval of %s does not silently pay the outstanding balance',async eventType=>{
 mockEvent.mockResolvedValue({eventId:'event-a',eventType});expect((await PATCH(request,{params:Promise.resolve({id:'expense'})})).status).toBe(200);
 expect(mockUpdate).toHaveBeenCalledWith({status:'approved'});expect(mockEvent).toHaveBeenCalledWith('actor',request);
});
it('leaves the legacy approval contract unchanged',async()=>{
 mockEvent.mockResolvedValue({eventId:'event-a',eventType:'wedding'});await PATCH(request,{params:Promise.resolve({id:'expense'})});expect(mockUpdate).toHaveBeenCalledWith({status:'approved',paid_amount:1000});
});
it('rejects a changed event before expense lookup or mutation',async()=>{
 mockEvent.mockRejectedValue(new ExpectedEventError('EVENT_CHANGED'));const result=await PATCH(request,{params:Promise.resolve({id:'expense'})});expect(result.status).toBe(409);expect(mockFrom).not.toHaveBeenCalled();expect(mockUpdate).not.toHaveBeenCalled();
});
