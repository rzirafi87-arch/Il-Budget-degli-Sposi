// Server-side configuration only. A client preference or query parameter must
// never enable the celebrations. CELEBRATION_PREVIEW opens them on a Preview
// deployment only; CELEBRATIONS_PUBLIC is the separate, deliberate switch that
// publishes them on Production. Removing it and redeploying hides them again.
export function privateEventPreviewEnabled() {
  if (process.env.CELEBRATIONS_PUBLIC === '1') return true;
  return process.env.CELEBRATION_PREVIEW === '1' && process.env.VERCEL_ENV !== 'production';
}
