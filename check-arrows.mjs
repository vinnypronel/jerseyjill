import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:4321",
    viewport: { width: 1280, height: 850 },
  });
  await page.goto("/about/");
  await page.evaluate(() => document.fonts.ready);
  const pause = () => page.waitForTimeout(380);
  const style = (btn) =>
    btn.evaluate((el) => {
      const icon = getComputedStyle(el.querySelector(".btn-arrow"));
      return [
        icon.width,
        icon.opacity,
        el.offsetWidth,
        getComputedStyle(el).transform,
      ];
    });
  for (const selector of ["header .button", "main .button"]) {
    const btn = page.locator(selector);
    const start = await style(btn);
    assert.deepEqual(start.slice(0, 2), ["0px", "0"]);
    const left = (await page.locator("#menu a").first().boundingBox()).x;
    await btn.hover();
    await pause();
    const end = await style(btn);
    console.log(selector, start, end);
    assert.deepEqual(end.slice(0, 2), ["16px", "1"]);
    assert.equal(end[2] - start[2], 26);
    assert.equal(end[3], "matrix(1, 0, 0, 1, 4, -4)");
    assert(
      Math.abs((await page.locator("#menu a").first().boundingBox()).x - left) <
        1,
    );
    if (selector.startsWith("main"))
      await page.screenshot({ path: "previews/about-hover.png" });
    await page.mouse.move(2, 2);
    await pause();
    assert.deepEqual(await style(btn), start);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("Tab");
  await page.locator("main .button").focus();
  const focus = await style(page.locator("main .button"));
  assert.equal(focus[1], "1");
  assert.equal(focus[3], "none");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/lifevantage/");
  await page.locator(".join .button").hover();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  const phone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 812 },
  });
  await phone.goto("http://127.0.0.1:4321/about/");
  await phone.locator("main .button").tap();
  await phone.waitForURL("**/contact/");
  console.log("Passed");
} finally {
  await browser.close();
}
