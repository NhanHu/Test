// Bundle: GLB (from Blender) + Three.js + clips -> one self-contained HTML page.
// Usage: node build.mjs [path/to/character.glb] [out.html]
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const glb = resolve(process.argv[2] || '../out/character.glb');
const out = resolve(process.argv[3] || '../out/index.html');
writeFileSync('src/model.js', `export default ${JSON.stringify(readFileSync(glb).toString('base64'))};\n`);

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife',
  target: 'es2020', write: false, legalComments: 'none',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('template.html', 'utf8').replace('<script>/*BUNDLE*/</script>', () => `<script>${js}</script>`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
