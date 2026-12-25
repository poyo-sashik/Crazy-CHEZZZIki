import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, checksum, newer, validate } from '../src/updates.js';
const version = '1.10.0';
const data = JSON.stringify({
  version,
  body: '<main>Шахматы</main>',
  style: 'body{}',
  script: 'start()',
});
const sha256 = await checksum(data);
const manifest = { version, format: 1, sha256 };
const html = '<script type="application/json" id="chezz-package">' + data + '</script>';
function mock(info = manifest, page = html) {
  const calls = [];
  return {
    calls,
    read: async (path) => {
      calls.push(path);
      return calls.length === 1 ? JSON.stringify(info) : page;
    },
  };
}
test('Порядок выпусков и строгий формат версии', () => {
  assert.ok(newer('1.10.0', '1.9.9'));
  for (const v of ['1.2.0', '1.9.9', '2.1', '2.0.0-beta', '2.0.0/../x', '02.0.0', null, {}])
    assert.ok(!newer(v, '1.9.9'));
});
test('Загрузка только нового выпуска. Подмена кода и номера версии отклоняется', async () => {
  const { read, calls } = mock();
  const candidate = await check('1.9.9', null, read);
  assert.deepEqual(calls, ['updates/stable.json', 'versions/1.10.0/index.html']);
  assert.equal((await validate(candidate)).version, version);
  await assert.rejects(
    check('1.0.0', null, mock(manifest, html.replace('start', 'broken')).read),
    /checksum/,
  );
  await assert.rejects(
    check('1.0.0', null, mock({ ...manifest, version: '2.0.0' }).read),
    /content/,
  );
});
test('Нет загрузок старых, аварийных или несовместимых выпусков', async () => {
  for (const v of [version, '1.11.0']) {
    const { calls, read } = mock();
    assert.equal(await check(v, null, read), null);
    assert.equal(calls.length, 1);
  }
  await assert.rejects(check('1.0.0', sha256, mock().read), /blocked/);
  for (const bad of [{ version: '../../other' }, { format: 2 }, { sha256: 'bad' }]) {
    const { calls, read } = mock({ ...manifest, ...bad });
    await assert.rejects(check('1.0.0', null, read), /manifest/);
    assert.equal(calls.length, 1);
  }
});

test('Опубликованный манифест соответствует сохранённому HTML игры', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (file) => readFile(new URL('../' + file, import.meta.url), 'utf8');
  const release = await check('0.0.0', null, read);
  assert.ok(release);
  const payload = await validate(release);
  assert.match(payload.body, /id="board"/);
});
