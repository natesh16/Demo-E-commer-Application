import { test as base, expect } from "@playwright/test";

/**
 * Shared E2E fixture. First-visit overlays (the guided tour and the timed
 * newsletter popup) are dismissed through storage so they never intercept
 * pointer events in the middle of a flow.
 */
export const test = base.extend({
  page: async ({ page }, run) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "shopverse:v1:ui",
        JSON.stringify({
          state: { tourDone: true, newsletterDismissed: true, currency: "INR", autoAdvanceOrders: true },
          version: 1,
        })
      );
      window.sessionStorage.setItem("shopverse:newsletter-shown", "1");
    });
    await run(page);
  },
});

export { expect };
