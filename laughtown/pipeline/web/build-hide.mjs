import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('src/hide_model.js', `export default ${JSON.stringify(readFileSync('../out/hide_assets.glb').toString('base64'))};\n`);
writeFileSync('src/hide.js', ['src/hide_head.js', '/tmp/clips.js', '/tmp/chars.js', 'src/hide_story.js', '/tmp/autoqa2.js'].map(f => readFileSync(f, 'utf8')).join('\n'));
const res = await build({ entryPoints: ['src/hide.js'], bundle: true, minify: false, format: 'iife', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json' } });
const f = p => readFileSync('node_modules/@fontsource/' + p).toString('base64');
const html = readFileSync('town.html', 'utf8')
  .replace('/*FONT_CAP*/', f('montserrat/files/montserrat-latin-900-normal.woff2'))
  .replace('/*FONT_HAND*/', f('caveat/files/caveat-latin-700-normal.woff2'))
  .replace('/*FONT_SIGN*/', f('lilita-one/files/lilita-one-latin-400-normal.woff2'))
  .replace('<script>/*BUNDLE*/</script>', () => `<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync('../out/hide.html', html);
console.log('wrote ../out/hide.html', (html.length / 1024 | 0) + ' KB');
