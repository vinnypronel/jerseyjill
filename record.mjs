import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [true, false].map(async (mobile) => {
      const viewport = mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 820 };
      const page = await browser.newPage({
        viewport,
        hasTouch: mobile,
        isMobile: mobile,
        recordVideo: { dir: "test-results", size: viewport },
      });
      const pause = (ms) => page.waitForTimeout(ms);
      await page.goto("http://127.0.0.1:4321/");
      await page.route("**/olylife/", async (r) => {
        await pause(2450);
        await r.continue();
      });
      await pause(1300);
      if (mobile) {
        await page.tap("#toggle");
        await pause(1850);
        await page.tap("#toggle");
        await pause(650);
      } else {
        for (const i of [2, 3, 4]) {
          await page.hover("#menu a:nth-child(" + i + ")");
          await pause(520);
        }
      }
      await page.mouse.move(220, 370);
      await page.mouse.wheel(0, mobile ? 550 : 780);
      await pause(1200);
      await page.locator("summary").first().click();
      await pause(1100);
      await page.mouse.wheel(0, 750);
      await pause(1100);
      if (!mobile) {
        for (const i of [1, 2, 3]) {
          await page.hover("footer nav[aria-label='Meet Jill links'] a:nth-child(" + i + ")");
          await pause(580);
        }
      }
      await page.mouse.wheel(0, -2000);
      await pause(1400);
      if (!mobile) await page.hover(".paths a:first-child");
      await pause(500);
      await page.click(".paths a:first-child");
      await page.waitForURL("**/olylife/");
      await pause(1650);
      await page.goBack();
      await page.waitForSelector(".paths");
      await pause(1200);
      const video = page.video();
      await page.context().close();
      await video.saveAs(
        "test-results/" + (mobile ? "mobile" : "desktop") + ".webm",
      );
    }),
  );
} finally {
  await browser.close();
}
