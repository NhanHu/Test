// Bundle the short scene into one HTML file (assets.glb + font inlined).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('src/assets_model.js', `export default ${JSON.stringify(readFileSync('../out/assets.glb').toString('base64'))};\n`);
const res = await build({ entryPoints: ['src/short.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const font = readFileSync('node_modules/@fontsource/montserrat/files/montserrat-latin-900-normal.woff2').toString('base64');
const html = readFileSync('short.html', 'utf8').replace('/*FONT*/', font)
  .replace('<script>/*BUNDLE*/</script>', () => `<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync('../out/short.html', html);
console.log('wrote ../out/short.html', (html.length / 1024 | 0) + ' KB');
