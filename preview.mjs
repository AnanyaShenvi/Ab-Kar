import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  await p.goto("http://127.0.0.1:3000", { timeout: 90000 });
  await p.locator("[name=phone]").waitFor({ timeout: 60000 });
  for (const width of [390, 320, 1280]) {
    await p.setViewportSize({ width, height: 812 });
    await p.screenshot({ path: "mobile/welcome" + width + ".png" });
  }
  await p.setViewportSize({ width: 390, height: 812 });
  await p.route("**/api/v1", (route) =>
    route.fulfill({
      json: {
        me: { name: "Asha" },
        areas: [{ id: "Gachibowli" }],
        matches: [],
      },
    }),
  );
  await p.reload();
  await p.locator("[name=flight]").waitFor();
  await p.screenshot({ path: "mobile/new-trip.png" });
} finally {
  await browser.close();
}
