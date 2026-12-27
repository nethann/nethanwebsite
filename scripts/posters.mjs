/**
 * Photographs every exhibit of the Engineering Archive for phones and for browsers without 3D graphics.
 * Run it after adding a project or changing its exhibit, with `npm run dev` running in another window:
 *   node scripts/posters.mjs [id ...]
 */
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
await page.goto(process.env.URL ?? 'http://localhost:5173/engineering/');
await page.waitForFunction(() => window.__stage);
await page.addStyleTag({ content: '.front, .bar, .skip, .names, vite-error-overlay { display: none !important; }' });
const every = await page.evaluate(() => [...document.querySelectorAll('.row')].map((r) => r.id.slice(4)));
for (const id of process.argv.length > 2 ? process.argv.slice(2) : every) {
  await page.evaluate(async (id) => { const s = window.__stage; await s.show(id, true); s.resize(); s.from = { x: 60, y: 50, w: 1080, h: 790 }; s.draw(); }, id);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `public/archive/poster/${id}.jpg`, type: 'jpeg', quality: 82 });
  console.log(id);
}
await browser.close();
