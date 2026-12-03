import { build } from 'esbuild';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const LW = '/home/claude/war3/'; const LS = '/home/claude/lastwords/src/';
writeFileSync('src/war_model.js', `export default ${JSON.stringify(readFileSync('../out/war_assets.glb').toString('base64'))};\n`);
copyFileSync(LW + 'audio/words.json', 'src/war_words.json'); copyFileSync(LW + 'audio/timing.json', 'src/war_timing.json');
writeFileSync('src/war3.js', ['src/war_head.js', LS + 'clips.js', LS + 'chars.js', LW + 'src/war3_story.js', LW + 'src/autoqa.js'].map(f => readFileSync(f, 'utf8')).join('\n'));
const res = await build({ entryPoints: ['src/war3.js'], bundle: true, minify: false, format: 'iife', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json' } });
const f = p => readFileSync('node_modules/@fontsource/' + p).toString('base64');
const html = readFileSync('town.html', 'utf8')
  .replace('/*FONT_CAP*/', f('montserrat/files/montserrat-latin-900-normal.woff2'))
  .replace('/*FONT_HAND*/', f('caveat/files/caveat-latin-700-normal.woff2'))
  .replace('/*FONT_SIGN*/', f('lilita-one/files/lilita-one-latin-400-normal.woff2'))
  .replace('<script>/*BUNDLE*/</script>', () => `<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync('../out/war3.html', html);
console.log('wrote ../out/war3.html', (html.length / 1024 | 0) + ' KB');
