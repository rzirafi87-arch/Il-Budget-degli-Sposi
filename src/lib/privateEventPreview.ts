// Server-side configuration only. A client preference or query parameter must
// never enable the private event experience on the public deployment.
export function privateEventPreviewEnabled() {
  return process.env.CELEBRATION_PREVIEW === '1' && process.env.VERCEL_ENV !== 'production';
}
