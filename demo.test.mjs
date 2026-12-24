import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const origin = "http://127.0.0.1:3107";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [390, 1280, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 812 },
      isMobile: width < 600,
      hasTouch: width < 600,
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(45000);
    const errors = [],
      unexpected = [];
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 250));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const shot = async (name) => {
      await expect(
        page.getByText("Demo mode: these riders are not real", { exact: true }),
      ).toBeVisible();
      await expect(
        page.locator(
          'input[type=file],a[href^="upi:"],a[href^="tel:"],input[name=phone]',
        ),
      ).toHaveCount(0);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: "mobile/demo-" + width + "-" + name + ".png",
        fullPage: true,
        caret: "initial",
      });
    };
    if (width === 390) {
      await page.goto(origin);
      const entry = page.getByRole("link", { name: "Try the demo" });
      await expect(entry).toBeVisible();
      await page.screenshot({ path: "mobile/demo-home.png" });
    }
    // Allow only the demo document and local static assets. Record and abort
    // everything else, even if client code silently handles a failed request.
    await page.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (
        u.origin === origin &&
        req.method() === "GET" &&
        (u.pathname === "/demo" ||
          u.pathname.startsWith("/_next/static/") ||
          u.pathname === "/favicon.ico")
      )
        return route.continue();
      unexpected.push(req.method() + " " + u.pathname);
      return route.abort();
    });
    if (width === 390)
      await page.getByRole("link", { name: "Try the demo" }).click();
    else await page.goto(origin + "/demo");
    await page.waitForURL(origin + "/demo");
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(
      () =>
        document.querySelector("input[type=time]")?.defaultValue === "09:40",
    );
    await shot("start");
    await page.getByText("Chat with demo help").click();
    await click("Who books the cab?");
    await expect(page.getByText(/never takes payment/)).toBeVisible();
    await page.getByText("Chat with demo help").click();
    const area = page.locator("select[name=area]");
    await area.selectOption(width === 1280 ? "HITEC City" : "Gachibowli");
    await page.locator("[name=clock]").fill("23:55");
    await click("Find co-riders →");
    const requests = page.getByRole("button", { name: "Send request" });
    await expect(requests).toHaveCount(2);
    await shot("matches");
    await requests.nth(width === 320 ? 0 : 1).click();
    await expect(page.getByText("4826")).toBeVisible();
    await expect(page.getByText(/Meeting point 1/)).toBeVisible();
    await shot("ride");
    const amount = page.locator("input[name=fare]");
    await amount.fill("-10");
    await click("Split fare");
    await expect(amount).toBeVisible();
    await amount.fill("660.01");
    await click("Split fare");
    await expect(page.getByText("Fare · ₹660.01")).toBeVisible();
    const lines = await page
      .locator("section")
      .first()
      .locator("p")
      .allTextContents();
    assert.equal(lines.length, 2);
    assert.equal(
      lines.reduce(
        (total, line) => total + Math.round(Number(line.split("₹")[1]) * 100),
        0,
      ),
      66001,
    );
    if (width !== 320) assert(lines.some((line) => line.includes("₹340.01")));
    await shot("split");
    await expect(page.getByText("Sign up for real rides")).toHaveAttribute(
      "href",
      "/#signup",
    );
    await click("Restart demo");
    await expect(area).toHaveValue("");
    await expect(page.getByText("Exit")).toHaveAttribute("href", "/");
    await page.reload();
    await expect(area).toHaveValue("");
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(
      width,
      "PASS: full flow, restart, no API, messages or third-party requests",
    );
    await page.close();
  }
  // The browser entry and its shared modules must not import persistence or messaging.
  for (const file of [
    "app/demo/page.tsx",
    "app/ride-ui.tsx",
    "app/art.tsx",
    "money.ts",
    "matching.ts",
  ]) {
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB)\b|from ["'][^"']*\/(db|logic|sms|client)["']/,
    );
  }
} finally {
  await browser.close();
}
