import { chromium, expect } from "@playwright/test";
import { randomInt } from "node:crypto";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const port of [3000, 3107]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 812 },
    });
    page.setDefaultTimeout(45000);
    await page.goto("http://127.0.0.1:" + port);
    await page
      .getByText(/No SMS/i)
      .first()
      .waitFor();
    const phone = "91" + randomInt(10000000, 99999999);
    const input = (n) => page.locator("[name=" + n + "]");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await input("phone").fill(
      "+91 " + phone.slice(0, 5) + " " + phone.slice(5),
    );
    await click("Find a ride");
    await input("name").fill("Demo Rider");
    await input("code").fill("000000");
    await click("Verify & continue");
    await page.getByText("Incorrect code").waitFor();
    await input("code").fill("246810");
    await click("Verify & continue");
    await input("flight").waitFor();
    await click("Profile");
    await expect(
      page.getByText("+" + "91 " + phone, { exact: false }),
    ).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await click("Delete account & data");
    await input("phone").waitFor();
    console.log(
      "PASS",
      port,
      "formatted number, wrong code rejected, test code accepted, test account removed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
