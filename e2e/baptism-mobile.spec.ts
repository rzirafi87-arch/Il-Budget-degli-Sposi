import { test } from "@playwright/test";

// The Baptism moved from its own family planner to the celebration page (like First Communion
// and Confirmation). Its lifecycle is covered by celebration-lifecycle.spec.ts; here the old
// address, still in emails and bookmarks, must carry the chosen event to the new page.
test("[BAPTISM] the old page sends the chosen event to the celebration page", async ({ page }) => {
  await page.goto("/it/battesimo?eventId=synthetic-baptism");
  await page.waitForURL(/\/it\/anteprima\/feste\?eventId=synthetic-baptism&type=baptism$/, { waitUntil: "commit" });
  await page.goto("/it/battesimo");
  await page.waitForURL(/\/it\/anteprima\/feste\?type=baptism$/, { waitUntil: "commit" });
});
