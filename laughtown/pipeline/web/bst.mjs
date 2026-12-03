import { build } from 'esbuild';
await build({ entryPoints: ['/home/claude/styletest/scene.js'], bundle: true, outfile: '/home/claude/styletest/bundle.js', format: 'iife', nodePaths: ['/home/claude/laughtown/pipeline/web/node_modules'] });
