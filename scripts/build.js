import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { checksum, newer } from '../src/updates.js';
async function bundle(name) {
  const result = await build({
    entryPoints: ['src/' + name + '.js'],
    bundle: true,
    format: 'iife',
    target: 'safari14',
    write: false,
  });
  return result.outputFiles[0].text;
}
const [template, style, script, loader, metadata] = await Promise.all([
  readFile('src/index.html', 'utf8'),
  readFile('src/style.css', 'utf8'),
  bundle('main'),
  bundle('loader'),
  readFile('package.json', 'utf8'),
]);
const { version } = JSON.parse(metadata);
if (!newer(version, '0.0.0')) throw Error('Invalid game version');
const body = template.split('<body>')[1].split('<script>')[0];
const data = JSON.stringify({ version, style, body, script }).replaceAll('<', '\\u003c');
const html =
  template.split('<style>')[0] +
  '<style id="game-style"></style></head><body>' +
  '<script type="application/json" id="chezz-package">' +
  data +
  '</script>\n<script>' +
  loader.replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>\n';
await mkdir('dist', { recursive: true });
await writeFile('dist/CrazyChezz.html', html);
console.log('Built Crazy Chezz ' + version);
if (process.argv.includes('--release')) {
  const path = 'updates/stable.json';
  let previous;
  try {
    previous = JSON.parse(await readFile(path, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  if (previous && !newer(version, previous.version))
    throw Error('Increase package.json version before publishing');
  await mkdir('updates', { recursive: true });
  await mkdir('versions/' + version, { recursive: true });
  await writeFile('versions/' + version + '/index.html', html, { flag: 'wx' });
  await writeFile(
    path,
    JSON.stringify({ format: 1, version, sha256: await checksum(data) }, null, 2) + '\n',
  );
}
