// node studio/make.mjs <dev server> <work folder>: saves the drawings and the two exported models.
import { writeFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const [base = 'http://localhost:5173', out = 'studio/work'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto(`${base}/studio/draw.html`); await p.waitForFunction('window.__done', null, { timeout: 60000 });
const { art, glb, box } = await p.evaluate(() => ({ art: window.__art, glb: window.__glb, box: window.__gbox }));
for (const [k, v] of Object.entries(art)) await writeFile(`${out}/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
for (const [k, v] of Object.entries(glb)) await writeFile(`${out}/${k}.glb`, Buffer.from(v, 'base64'));
console.log(Object.keys(art).length, 'drawings; guitar bounds', JSON.stringify(box)); await b.close();
