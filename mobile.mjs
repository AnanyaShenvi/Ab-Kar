import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const url = "http://127.0.0.1:3107";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, n) => button(p, n).click();
const field = (p, n) => p.locator('[name="' + n + '"]');
const fill = (p, n, v) => field(p, n).fill(v);
const see = (p, s) => p.getByText(s, { exact: false }).first().waitFor();
async function snap(p, n) {
  await p.waitForTimeout(200);
  await p.screenshot({ path: "mobile/" + n + ".png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    n,
  );
}
async function layouts(p, n) {
  const initial = p.viewportSize();
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 812 });
    await snap(p, n + "-" + width);
  }
  await p.setViewportSize(initial);
  console.log("Layout OK", n);
}
async function demo(p) {
  const video = p.locator("video");
  await p.waitForFunction(
    () => document.querySelector("video")?.readyState >= 1,
  );
  const attrs = await video.evaluate((v) => [
    v.controls,
    v.playsInline,
    v.autoplay,
    v.paused,
    v.preload,
    v.poster.endsWith("/demo.jpg"),
    v.videoWidth,
    v.videoHeight,
  ]);
  assert.deepEqual(attrs, [
    true,
    true,
    false,
    true,
    "metadata",
    true,
    1920,
    1080,
  ]);
  assert((await p.request.get(url + "/demo.jpg")).ok());
  for (const [width, height] of [
    [320, 568],
    [390, 812],
    [1280, 812],
  ]) {
    await p.setViewportSize({ width, height });
    await snap(p, "home" + width);
    const box = await video.boundingBox(),
      cta = await button(p, "Find a ride").boundingBox();
    assert(Math.abs(box.width / box.height - 16 / 9) < 0.02);
    assert(cta.y + cta.height <= height, "CTA below screen at " + width);
  }
  await p.setViewportSize({ width: 390, height: 812 });
  await video.evaluate((v) => {
    v.muted = true;
    return v.play();
  });
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.25,
  );
  await video.evaluate((v) => v.pause());
  console.log("Playback passed");
}
const pages = [];
async function page(width) {
  const p = await browser.newPage({
    viewport: { width, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  pages.push(p);
  p.setDefaultTimeout(60000);
  await p.goto(url, { timeout: 90000 });
  return p;
}
async function login(name, phone, width) {
  const p = await page(width);
  await field(p, "phone").waitFor({ timeout: 60000 });
  if (name === "Asha") {
    await demo(p);
    await snap(p, "login");
    await p.getByText("Privacy & safety").click();
    await layouts(p, "privacy");
    await p.getByText("Privacy & safety").click();
  }
  await fill(p, "phone", phone);
  await click(p, "Find a ride");
  await field(p, "name").waitFor();
  if (name === "Asha") await layouts(p, "otp");
  await fill(p, "name", name);
  await fill(p, "code", "246810");
  await click(p, "Verify & continue");
  await field(p, "flight").waitFor();
  return p;
}
const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
async function rider(name, phone, w, flight) {
  const p = await login(name, phone, w);
  if (await p.getByText("Edit your trip").count()) {
    await click(p, "Profile");
    p.once("dialog", (d) => d.accept());
    await click(p, "Remove trip");
    await field(p, "flight").waitFor();
  }
  await fill(p, "flight", flight);
  await fill(p, "date", date);
  await fill(p, "clock", "09:40");
  await field(p, "area").selectOption("Gachibowli");
  await snap(p, "trip" + w);
  if (w === 390) await layouts(p, "trip");
  const box = await button(p, "Find co-riders →").boundingBox();
  assert(
    box.y + box.height <= (await p.locator("nav").boundingBox()).y,
    "Trip action obstructed",
  );
  await click(p, "Find co-riders →");
  await p.locator("h1").filter({ hasText: "Matches" }).waitFor();
  await click(p, "Profile");
  if (w === 390) {
    await field(p, "photo").waitFor();
    await layouts(p, "profile");
  }
  for (const n of ["photo", "ticket"])
    await field(p, n).setInputFiles("mobile/login.png");
  await click(p, "Submit for review");
  await see(p, "Review pending");
  return p;
}
async function refresh(p, tab) {
  await p.reload({ waitUntil: "domcontentloaded" });
  await button(p, "Profile").waitFor();
  await click(p, tab);
}
try {
  const a = await rider("Asha", "9100000011", 390, "AI123");
  const b = await rider("Ravi", "9100000022", 320, "UK456");
  const admin = await login("Admin", "9000000000", 430);
  await click(admin, "Profile");
  await admin.getByText("Admin dashboard").click();
  await layouts(admin, "reviews");
  for (let i = 2; i > 0; i--) {
    await expect(button(admin, "Approve")).toHaveCount(i);
    await button(admin, "Approve").first().click();
  }
  await expect(button(admin, "Approve")).toHaveCount(0);
  await refresh(a, "Matches");
  await layouts(a, "matches");
  await click(a, "Request");
  await see(a, "Waiting");
  await refresh(b, "Matches");
  assert(!(await b.locator("body").innerText()).includes("9100000011"));
  await click(b, "Accept");
  await see(b, "View confirmed ride");
  await refresh(a, "My ride");
  await click(b, "My ride");
  await see(a, "9100000022");
  await see(b, "9100000011");
  const pin = await a.locator("section h1").innerText();
  await layouts(a, "ride");
  for (const p of [a, b]) {
    await fill(p, "pin", pin);
    await click(p, "Confirm");
    await field(p, "pin").waitFor({ state: "hidden" });
  }
  await click(b, "Create family link");
  const link = await b.locator("input[readonly]").inputValue();
  const family = await browser.newPage();
  await family.goto(link);
  await see(family, "On the way");
  await layouts(family, "family");
  await fill(b, "amount", "701.01");
  await fill(b, "upi", "demo@bank");
  await click(b, "Split fare");
  await see(b, "Fare ·");
  await refresh(a, "My ride");
  const upi = await a.locator('a[href^="upi:"]').getAttribute("href");
  assert(["350.50", "350.51"].includes(new URL(upi).searchParams.get("am")));
  assert.equal(await a.locator('a[href="tel:112"]').count(), 1);
  await a.locator('a[href^="upi:"]').scrollIntoViewIfNeeded();
  await layouts(a, "fare");
  for (const p of [a, b]) {
    await click(p, "I reached home");
    await expect(button(p, "I reached home")).toBeDisabled();
  }
  await family.reload();
  await see(family, "Reached home");
  await refresh(admin, "Profile");
  await admin.getByText("Admin dashboard").click();
  await see(admin, "1 completed");
  await layouts(admin, "admin");
  a.once("dialog", (dialog) => dialog.accept("Test incident"));
  await click(a, "Report");
  await see(a, "Report submitted");
  await refresh(admin, "Profile");
  await admin.getByText("Admin dashboard").click();
  await see(admin, "Test incident");
  await layouts(admin, "reports");
  await click(a, "Profile");
  a.once("dialog", (dialog) => dialog.accept());
  await click(a, "Delete account & data");
  await field(a, "phone").waitFor();
  await refresh(b, "My ride");
  await see(b, "No confirmed ride");
  await click(b, "Profile");
  b.once("dialog", (dialog) => dialog.accept());
  await click(b, "Delete account & data");
  await field(b, "phone").waitFor();
  console.log("PASS");
} catch (e) {
  for (const p of pages)
    console.log((await p.locator("body").innerText()).slice(0, 400));
  throw e;
} finally {
  await browser.close();
}
