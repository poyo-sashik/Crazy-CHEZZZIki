import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

// A single document also works under file://, including WKWebView with no network.
const [template, style, bundle] = await Promise.all([
  readFile('src/index.html', 'utf8'),
  readFile('src/style.css', 'utf8'),
  build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    target: 'safari14',
    write: false,
  }),
]);
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = template
  .replace('/* GAME_STYLE */', () => style)
  .replace('/* GAME_SCRIPT */', () => script);
if (!html.includes(script) || !html.includes(style))
  throw new Error('Missing HTML insertion point');
await mkdir('dist', { recursive: true });
await writeFile('dist/CrazyChezz.html', html);
console.log('Built dist/CrazyChezz.html');
