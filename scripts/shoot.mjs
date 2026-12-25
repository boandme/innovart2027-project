// Gallery screenshots. Chromium's fake microphone plays a synthesized sung attempt (scripts/make-wav.ts),
// so the results shown are produced by the real analysis pipeline. Run against `npm start` on :3100.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [wavDir, outDir] = process.argv.slice(2);
const URL = "http://localhost:3100";
const state = `${wavDir}/state.json`;
const fs = require("fs");
const args = (wav) => ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`, "--autoplay-policy=no-user-gesture-required"];

async function session(wav, fn, viewport = { width: 1500, height: 1000 }) {
  const browser = await chromium.launch({ args: args(wav) });
  const ctx = await browser.newContext({ viewport, permissions: ["microphone"], storageState: fs.existsSync(state) ? state : undefined });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await fn(page);
  await ctx.storageState({ path: state });
  await browser.close();
}
async function pick(page, phrase) {
  const opt = page.getByRole("button", { name: phrase, exact: true });
  if (!(await opt.count())) { await page.fill("#newp", phrase); await page.getByRole("button", { name: "Add", exact: true }).click(); }
  else await opt.click();
  await page.waitForTimeout(700);
}
async function attempt(page, stepLabel, taps, offset = 0, shotMid) {
  await page.click(`button[aria-label^="Step ${stepLabel}"]`);
  await page.getByRole("button", { name: /^(Start|Try again)$/ }).click();
  const t0 = Date.now();
  for (const t of taps) {
    const w = (t + offset) * 1000 + 100 - (Date.now() - t0);
    if (w > 0) await page.waitForTimeout(w);
    await page.keyboard.press("Space");
    if (shotMid && t === taps[2]) { await page.waitForTimeout(250); await page.screenshot({ path: shotMid }); }
  }
  await page.getByRole("button", { name: "Try again" }).waitFor({ timeout: 40000 });
  console.log(stepLabel, (await page.locator('[aria-live="polite"]').innerText()).trim());
}
const shot = async (page, name) => { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: `${outDir}/${name}` }); };

if (fs.existsSync(state)) fs.unlinkSync(state);
const GM = [0.98, 2.10, 3.26, 4.12, 5.06, 6.16], COF = [0.98, 1.91, 3.01, 4.12];

const studio = async (page, phrase) => { await page.goto(`${URL}/studio`); await page.waitForTimeout(800); await pick(page, phrase); };
await session(`${wavDir}/gm.wav`, async (page) => {
  await page.goto(URL);
  await page.waitForTimeout(500);
  await shot(page, "01-landing.png");
  await studio(page, "Good night, Oluwaseun");
  await page.click('button[aria-label^="Step 1"]');
  await shot(page, "02-studio-compose.png");
});
// one attempt per browser session, so the fake microphone file starts from the top each time
await session(`${wavDir}/cof.wav`, async (page) => { await studio(page, "I want coffee"); await attempt(page, "1", COF); });
await session(`${wavDir}/gm.wav`, async (page) => { await studio(page, "Good morning, Maria"); await attempt(page, "3", GM); });
await session(`${wavDir}/gm4.wav`, async (page) => { await studio(page, "Good morning, Maria"); await attempt(page, "4", GM, 8.3); });
await session(`${wavDir}/gm.wav`, async (page) => {
  await studio(page, "Good morning, Maria");
  await attempt(page, "2", GM, 0, `${outDir}/03-singing-along.png`);
  await shot(page, "04-result-right-on.png");
});
await session(`${wavDir}/cof.wav`, async (page) => { await studio(page, "I want coffee"); await attempt(page, "2", COF); await shot(page, "05-result-feedback.png"); });
await session(`${wavDir}/gm.wav`, async (page) => {
  await page.goto(`${URL}/songbook`);
  await page.waitForTimeout(1500);
  await shot(page, "06-songbook.png");
  await page.goto(`${URL}/setup`);
  await page.waitForTimeout(500);
  await page.fill("#nm", "Ana");
  await shot(page, "07-therapist-plan.png");
  await page.goto(`${URL}/how`);
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 1250));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/08-how-it-works.png` });
});
await session(`${wavDir}/gm.wav`, async (page) => {
  await page.goto(`${URL}/studio`);
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Good morning, Maria", exact: true }).click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "See an example attempt" }).first().click();
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${outDir}/09-mobile.png` });
}, { width: 390, height: 844 });
