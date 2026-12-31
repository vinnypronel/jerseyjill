import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ baseURL: "http://127.0.0.1:4321" });
p.setDefaultTimeout(4000);
p.on("pageerror", (e) => console.error(e));
try {
  await p.goto("/");
  for (const logo of await p.locator(".logo, figcaption").all()) {
    assert.equal((await logo.innerText()).trim(), "Jersey Jill");
  }
  assert.match(await p.title(), /\| Jersey Jill$/);
  assert.match(
    await p.locator("footer small").innerText(),
    /Jill From Jersey LLC/,
  );
  for (const [width, height, name] of [
    [1536, 695],
    [1920, 869],
    [1366, 625],
    [1280, 600],
    [1024, 600],
    [1440, 900, "desktop"],
    [390, 844, "mobile"],
    [320, 600],
    [844, 390],
    [768, 1024],
    [901, 768],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => document.fonts.ready);
    if (width >= 901) {
      const bottom = await p.locator(".hero").evaluate((el) => el.getBoundingClientRect().bottom);
      assert(bottom <= height + 1, `Hero ends at ${bottom}px on ${width}×${height}`);
      if (width === 1536) await p.screenshot({ path: "previews/laptop.png" });
    }
    if (name)
      await p.screenshot({ path: "previews/" + name + ".png", fullPage: true });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
    if (width <= 900) {
      await p.click("#toggle");
      await p.waitForTimeout(720);
      if (name) await p.screenshot({ path: "previews/menu.png" });
      await p.keyboard.press("Escape");
      assert(await p.locator("#menu").isHidden());
    } else {
      assert(await p.locator("header").evaluate((el) => el.offsetHeight < 110));
    }
    if (name) {
      if (width <= 900) await p.click("#toggle");
      await p.click('#menu a[href="/my-journey/"]');
      await p.waitForURL("**/my-journey/");
      assert.equal(
        (await p.locator("#menu [aria-current]").innerText()).trim(),
        "My Journey",
      );
      assert.equal(
        await p.locator("#toggle").getAttribute("aria-expanded"),
        "false",
      );
      await p.click("header .logo");
      await p.waitForURL("http://127.0.0.1:4321/");
    }
  }
  await p.hover('#menu a[href="/olylife/"]');
  await p.waitForTimeout(350);
  console.log(
    await p
      .locator('#menu a[href="/olylife/"]')
      .evaluate((e) => getComputedStyle(e).backgroundSize),
  );
  await p.mouse.wheel(0, 850);
  await p.waitForTimeout(950);
  assert(
    await p.locator("#thumb").evaluate((e) => e.classList.contains("visible")),
  );
  await p.hover('footer nav[aria-label="Meet Jill links"] a:first-child');
  await p.waitForTimeout(2700);
  assert(
    await p.locator("#thumb").evaluate((e) => !e.classList.contains("visible")),
  );
  await p.evaluate(() => scrollTo(0, 0));
  await p.route("**/olylife/", async (route) => {
    await new Promise((r) => setTimeout(r, 6000));
    await route.continue().catch(() => {});
  });
  await p.locator(".paths a").first().click();
  const samples = [];
  for (let i = 0; i < 9; i++) {
    await p.waitForTimeout(580);
    samples.push(
      await p
        .locator("#progress")
        .evaluate((e) => getComputedStyle(e, "::before").transform),
    );
  }
  console.log(samples);
  assert(new Set(samples).size > 6);
  await p.waitForURL("**/olylife/");
  await p.goBack();
  await p.waitForSelector(".paths");
  await p.route("**/lifevantage/", (r) => r.abort());
  await p.locator(".paths a").last().click();
  await p.waitForSelector("#failure");
  await p.locator(".paths a").first().click();
  await p.waitForTimeout(400);
  await p.click('#menu a[href="/about/"]');
  await p.waitForURL("**/about/");
  await p.waitForTimeout(450);
  assert(
    await p
      .locator("#progress")
      .evaluate((e) => getComputedStyle(e).opacity === "0"),
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.unrouteAll({ behavior: "ignoreErrors" });
  for (const path of [
    "/",
    "/about/",
    "/olylife/",
    "/lifevantage/",
    "/contact/",
  ]) {
    await p.goto(path);
    await p.evaluate(() => document.fonts.ready);
    for (const [width, zoom] of [
      [320, 1],
      [640, 2],
      [1440, 2],
      [1440, 1],
    ]) {
      await p.setViewportSize({ width, height: 850 });
      const fits = await p.evaluate((scale) => {
        document.body.style.zoom = String(scale);
        document
          .querySelectorAll("details")
          .forEach((item) => (item.open = true));
        return document.documentElement.scrollWidth <= innerWidth;
      }, zoom);
      assert(fits, path + " overflow at " + width + "px, zoom " + zoom);
    }
  }
  assert(await p.locator("#progress").isHidden());
  console.log("Passed");
} finally {
  await browser.close();
}
