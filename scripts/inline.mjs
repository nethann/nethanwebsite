// Folds each built page's modules into the page itself, for preview hosts that
// may refuse a script's own imports. The normal build does not need this.
import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { rolldown } from 'rolldown';

for (const page of ['index.html', 'engineering/index.html', 'music/index.html', 'photography/index.html']) {
  const file = resolve('build', page);
  let html = await readFile(file, 'utf8');
  const src = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)[1];
  const bundle = await rolldown({ input: resolve(dirname(file), src) });
  const { output } = await bundle.generate({ format: 'es', codeSplitting: false, minify: true });
  if (output.length !== 1) throw new Error(`${page}: expected one chunk, got ${output.length}`);
  const code = output[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  html = html
    .replace(/\s*<script type="module"[^>]*src=[^>]*><\/script>/, '')
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace('</body>', () => `  <script type="module">${code}</script>\n  </body>`);
  await writeFile(file, html);
}
for (const f of await readdir('build/assets')) if (f.endsWith('.js')) await rm(`build/assets/${f}`);

// The same host does not serve .glb files: carry the studio model as text.
const model = (await readFile('build/studio/studio.glb')).toString('base64');
await writeFile('build/studio/studio.json', JSON.stringify(model.match(/.{1,100000}/g)));
await rm('build/studio/studio.glb');
