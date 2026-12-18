// 原価計算ツール画面の動作確認（headless Chromium）。実行: node tools/check-menu-cost-ui.js
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("file://" + path.join(__dirname, "../business/products/menu-cost/index.html"));
  await page.fill("#menuName", "鶏の唐揚げ定食");
  await page.fill("#menuPrice", "900");
  await page.fill("#monthlySales", "120");
  const row = page.locator("#ingredients .row").first();
  await row.locator(".n").fill("鶏もも肉");
  await row.locator(".p").fill("0.4");
  await row.locator(".a").fill("250");
  await page.click("#addMenu");
  const text = await page.locator("#summary").innerText();
  console.log(text);
  if (errors.length) { console.error("PAGE ERRORS:", errors); process.exitCode = 1; }
  await browser.close();
})();
