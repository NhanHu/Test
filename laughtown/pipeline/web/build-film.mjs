import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync('src/forge_model.js', `export default ${JSON.stringify(readFileSync('../out/forge_assets.glb').toString('base64'))};\n`);
writeFileSync('src/film.js', readFileSync('src/film_head.js', 'utf8') + '\n' + readFileSync('src/film_body.js', 'utf8'));
const res = await build({ entryPoints: ['src/film.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json' } });
const f = p => readFileSync('node_modules/@fontsource/' + p).toString('base64');
const html = readFileSync('town.html', 'utf8')
  .replace('/*FONT_CAP*/', f('montserrat/files/montserrat-latin-900-normal.woff2'))
  .replace('/*FONT_HAND*/', f('caveat/files/caveat-latin-700-normal.woff2'))
  .replace('/*FONT_SIGN*/', f('lilita-one/files/lilita-one-latin-400-normal.woff2'))
  .replace('<script>/*BUNDLE*/</script>', () => `<script>${res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync('../out/film.html', html);
console.log('wrote ../out/film.html', (html.length / 1024 | 0) + ' KB');
