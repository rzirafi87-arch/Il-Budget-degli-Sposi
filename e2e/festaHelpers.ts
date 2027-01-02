import { expect, type Page } from '@playwright/test';

/**
 * A new festa opens on /festa/dashboard, inside the wedding menu. The tests of the single festa page
 * then open that page for the event the server selected, as before.
 */
export async function openCreatedFesta(page: Page) {
  await page.waitForURL(/\/festa\/dashboard$/);
  const current = await page.evaluate(async () => {
    const key = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k));
    const token = key ? JSON.parse(localStorage.getItem(key)!).access_token : '';
    const response = await fetch('/api/my/current-event', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    return (await response.json()).currentEvent as { eventId: string; eventType: string };
  });
  expect(current?.eventId).toBeTruthy();
  const locale = new URL(page.url()).pathname.split('/')[1];
  await page.goto(`/${locale}/anteprima/feste?eventId=${current.eventId}&type=${current.eventType}`);
  await page.waitForURL(/eventId=/);
}
