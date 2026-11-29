/** @jest-environment node */
jest.mock('next/server',()=>({NextResponse:{json:(body:unknown,init?:{status?:number})=>({status:init?.status??200,json:async()=>body})}}));
const mockAccess=jest.fn(),mockInsert=jest.fn();
jest.mock('@/lib/financialAuthorization',()=>({requireFinancialAccess:()=>mockAccess(),financialErrorResponse:()=>({status:500}),requireSameEventSavedSupplier:jest.fn()}));
jest.mock('@/lib/supabaseServer',()=>({getServiceClient:()=>({from:(table:string)=>{const chain={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),single:async()=>({data:{id:table+'-id'},error:null}),insert:mockInsert};mockInsert.mockReturnValue(chain);return chain;}})}));
import {POST} from './route';
import type {NextRequest} from 'next/server';
const request={headers:new Headers(),json:async()=>({category:'Festa',subcategory:'Sala',amount:1000,status:'approved',spendType:'common',date:'2027-05-01',fromDashboard:false,paid_amount:1000})} as NextRequest;
beforeEach(()=>jest.clearAllMocks());
it.each(['birthday','fifty'])('an approved %s expense starts unpaid until a payment is recorded',async eventType=>{
 mockAccess.mockResolvedValue({currentEvent:{eventId:'event-a',eventType}});expect((await POST(request)).status).toBe(200);
 expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({event_id:'event-a',committed_amount:1000,paid_amount:0,status:'approved'}));
});
it('keeps legacy creation semantics for previously supported events',async()=>{
 mockAccess.mockResolvedValue({currentEvent:{eventId:'event-a',eventType:'wedding'}});expect((await POST(request)).status).toBe(200);
 expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({paid_amount:1000}));
});
