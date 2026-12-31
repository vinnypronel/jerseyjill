import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  baseURL: "http://127.0.0.1:4321",
  viewport: { width: 1280, height: 800 },
});
p.setDefaultTimeout(4000);
try {
  await p.goto("/");
  const first = p.locator("summary").first();
  await first.focus();
  await p.keyboard.press("Enter");
  await p.waitForTimeout(90);
  assert(
    await p
      .locator("#talk .faq-answer")
      .evaluate((e) => e.getAnimations().length > 0),
  );
  await p.keyboard.press("Space");
  await p.waitForTimeout(70);
  await p.keyboard.press("Enter");
  await p.waitForTimeout(420);
  assert(
    await p
      .locator("#talk")
      .evaluate((e) => e.open && !e.hasAttribute("data-closing")),
  );
  await p.locator("#videos summary").click();
  await p.waitForTimeout(450);
  assert.equal(await p.locator("details[open]").count(), 2);
  await first.click();
  await p.waitForTimeout(340);
  assert.equal(await p.locator("details[open]").count(), 1);
  await p.evaluate(() => scrollTo(0, 0));
  await p.locator(".paths a").first().click();
  await p.waitForURL("**/olylife/");
  await p.locator("#pemf summary").click();
  await p.waitForTimeout(420);
  assert(await p.locator("#pemf").evaluate((e) => e.open));
  await p.goto("/lifevantage/#labels");
  assert(await p.locator("#labels").evaluate((e) => e.open));
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator("#referral summary").click();
  assert(
    await p
      .locator("#referral .faq-answer")
      .evaluate((e) => e.getAnimations().length === 0 && e.parentElement.open),
  );
  await p.emulateMedia({ reducedMotion: "no-preference" });
  for (const route of [
    "about",
    "my-journey",
    "join-my-team",
    "contact",
    "olylife",
    "lifevantage",
    "privacy",
    "disclosures",
  ]) {
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.locator('footer a[href="/' + route + '/"]').click();
    await p.waitForURL("**/" + route + "/");
    await p.waitForTimeout(350);
    console.log(route, await p.locator("main h1").innerText());
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
      [320, 640],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => scrollTo(0, 0));
      await p.waitForTimeout(130);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route,
      );
      assert(
        await p.evaluate(() =>
          Array.from(
            document.querySelectorAll(".directory-list a span:first-child"),
          ).every(
            (el) =>
              el.offsetHeight < parseFloat(getComputedStyle(el).fontSize) * 1.6,
          ),
        ),
      );
      if (width !== 320)
        await p.screenshot({
          path: "previews/" + route + "-" + width + ".png",
          fullPage: true,
        });
    }
  }
  await p.goto("/contact/");
  assert.equal(
    await p.locator(".choices a").first().getAttribute("href"),
    "https://jillnj.thefrequencyawakening.com/book",
  );
  console.log("404", (await p.goto("/missing/")).status());
  console.log("Passed");
} finally {
  await b.close();
}
