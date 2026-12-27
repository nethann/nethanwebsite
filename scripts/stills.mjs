// Photographs the studio for visitors without 3D or with reduced motion. Needs `npm run dev` running.
// Playwright is only needed for this: npm i --no-save playwright-core
//   node scripts/stills.mjs [url] [chromium path]
import { chromium } from 'playwright-core';
const [, , base = 'http://localhost:5173', executablePath] = process.argv;
const shots = { enter: 4, build: 26, express: 52, capture: 67.6, finish: 98 };
await Promise.all(Object.entries(shots).map(async ([name, t]) => {
  const b = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 2000, height: 1250 } });
  await p.goto(`${base}/?quality=high#still`);
  await p.waitForFunction('window.__draw && window.__at', null, { timeout: 60000 });
  await p.addStyleTag({ content: '.bar, .track, #ties { visibility: hidden !important } .track * { visibility: hidden !important }' });
  for (let i = 0; i < 2; i++) await p.evaluate((t) => window.__at(t), t);
  await p.screenshot({ path: `public/studio/still-${name}.jpg`, type: 'jpeg', quality: 80 });
  await b.close();
}));
