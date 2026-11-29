jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); } }));
jest.mock('next/dynamic',()=>({__esModule:true,default:()=>()=>null}));
jest.mock('@/features/events/celebrations/CelebrationPlanner', () => ({ __esModule: true, default: () => null }));
import Page from '../[locale]/anteprima/feste/page';
import CreatePage from '../[locale]/anteprima/feste/nuova/page';
import ModulePage from '../[locale]/anteprima/feste/moduli/[module]/page';
const request = (eventId = '10000000-0000-0000-0000-000000000001', type = 'birthday') => ({ params: Promise.resolve({ locale: 'it' }), searchParams: Promise.resolve({ eventId, type }) });
const prior = process.env.CELEBRATION_PREVIEW;
afterEach(() => { if (prior === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = prior; });
it('leaves the new route unavailable by default even for valid parameters', async () => {
  delete process.env.CELEBRATION_PREVIEW;
  await expect(Page(request())).rejects.toThrow('NOT_FOUND');
  await expect(CreatePage({params:Promise.resolve({locale:'it'})})).rejects.toThrow('NOT_FOUND');
  await expect(ModulePage({params:Promise.resolve({locale:'it',module:'budget'}),searchParams:request().searchParams})).rejects.toThrow('NOT_FOUND');
});
it('allows only the five explicit preview modules and valid event identities',async()=>{
 process.env.CELEBRATION_PREVIEW='1';
 await expect(ModulePage({params:Promise.resolve({locale:'it',module:'constructor'}),searchParams:request().searchParams})).rejects.toThrow('NOT_FOUND');
 await expect(ModulePage({params:Promise.resolve({locale:'it',module:'budget'}),searchParams:request('invalid').searchParams})).rejects.toThrow('NOT_FOUND');
 const element=await ModulePage({params:Promise.resolve({locale:'it',module:'budget'}),searchParams:request().searchParams});
 expect(element.props.eventId).toBe('10000000-0000-0000-0000-000000000001');
});
it('rejects unsupported types and malformed identifiers with the flag enabled', async () => {
  process.env.CELEBRATION_PREVIEW = '1';
  await expect(Page(request('not-an-event'))).rejects.toThrow('NOT_FOUND');
  await expect(Page(request(undefined, 'wedding'))).rejects.toThrow('NOT_FOUND');
});
it('passes only the requested identity to the planner, leaving authorization to its API', async () => {
  process.env.CELEBRATION_PREVIEW = '1';
  const element = await Page(request(undefined, 'fifty'));
  expect(element.props).toEqual({ eventId: '10000000-0000-0000-0000-000000000001', eventType: 'fifty', locale: 'it' });
});
