import { privateEventPreviewEnabled } from '../privateEventPreview';

const priorFlag = process.env.CELEBRATION_PREVIEW, priorEnv = process.env.VERCEL_ENV;
afterEach(() => {
  if (priorFlag === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = priorFlag;
  if (priorEnv === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = priorEnv;
});
it.each([undefined, '0', 'true'])('keeps private navigation off for flag %s', flag => {
  if (flag === undefined) delete process.env.CELEBRATION_PREVIEW; else process.env.CELEBRATION_PREVIEW = flag;
  process.env.VERCEL_ENV = 'preview';
  expect(privateEventPreviewEnabled()).toBe(false);
});
it('cannot enable the private navigation on Production even with the flag set', () => {
  process.env.CELEBRATION_PREVIEW = '1'; process.env.VERCEL_ENV = 'production';
  expect(privateEventPreviewEnabled()).toBe(false);
});
it('enables it on the explicitly configured Preview', () => {
  process.env.CELEBRATION_PREVIEW = '1'; process.env.VERCEL_ENV = 'preview';
  expect(privateEventPreviewEnabled()).toBe(true);
});
it('opens the celebrations on Production only with the separate public switch', () => {
  const prior = process.env.CELEBRATIONS_PUBLIC;
  delete process.env.CELEBRATION_PREVIEW; process.env.VERCEL_ENV = 'production';
  process.env.CELEBRATIONS_PUBLIC = '0';
  expect(privateEventPreviewEnabled()).toBe(false);
  process.env.CELEBRATIONS_PUBLIC = '1';
  expect(privateEventPreviewEnabled()).toBe(true);
  if (prior === undefined) delete process.env.CELEBRATIONS_PUBLIC; else process.env.CELEBRATIONS_PUBLIC = prior;
});
