jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); } }));
jest.mock('@/features/events/celebrations/CelebrationPlanner', () => ({ __esModule: true, default: () => null }));
jest.mock('@/features/events/celebrations/CelebrationStart', () => ({ __esModule: true, default: () => null }));
import Page from '../[locale]/anteprima/feste/page';
const request = (eventId = '10000000-0000-0000-0000-000000000001', type = 'birthday') => ({ params: Promise.resolve({ locale: 'it' }), searchParams: Promise.resolve({ eventId, type }) });
const prior = process.env.CELEBRATION_PREVIEW;
afterEach(() => { if (prior === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = prior; });
it('leaves the new route unavailable by default even for valid parameters', async () => {
  delete process.env.CELEBRATION_PREVIEW;
  await expect(Page(request())).rejects.toThrow('NOT_FOUND');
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
it('opens setup without an event identifier and preserves the requested celebration type', async () => {
  process.env.CELEBRATION_PREVIEW = '1';
  const element = await Page({ params: Promise.resolve({ locale: 'fr' }), searchParams: Promise.resolve({ type: 'fifty' }) });
  expect(element.props).toEqual({ locale: 'fr', initialType: 'fifty' });
});
it('blocks setup and existing planners on Production regardless of the flag', async () => {
  const priorEnv = process.env.VERCEL_ENV; process.env.VERCEL_ENV = 'production'; process.env.CELEBRATION_PREVIEW = '1';
  try { await expect(Page(request())).rejects.toThrow('NOT_FOUND'); }
  finally { if (priorEnv === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = priorEnv; }
});
