import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const LW = '/home/claude/portal/'; const LS = '/home/claude/lastwords/src/';
writeFileSync('src/wish_model.js', `export default ${JSON.stringify(readFileSync('../out/wish_assets.glb').toString('base64'))};\n`);
copyFileSync(LW + 'audio/words.json', 'src/portal_words.json'); copyFileSync(LW + 'audio/timing.json', 'src/portal_timing.json');
writeFileSync('src/portal.js', ['src/portal_head.js', LS + 'clips.js', LS + 'chars.js', LW + 'src/portal_story.js', LW + 'src/autoqa.js'].map(f => readFileSync(f, 'utf8')).join('\n'));
const res = await build({ entryPoints: ['src/portal.js'], bundle: true, minify: false, format: 'iife', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json' } });
const f = p => readFileSync('node_modules/@fontsource/' + p).toString('base64');
const html = readFileSync('town.html', 'utf8')
  .replace('/*FONT_CAP*/', f('montserrat/files/montserrat-latin-900-normal.woff2'))
  .replace('/*FONT_HAND*/', f('caveat/files/caveat-latin-700-normal.woff2'))
  .replace('/*FONT_SIGN*/', f('lilita-one/files/lilita-one-latin-400-normal.woff2'))
  .replace('<script>/*BUNDLE*/</script>', () => `<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync('../out/portal.html', html);
console.log('wrote ../out/portal.html', (html.length / 1024 | 0) + ' KB');
