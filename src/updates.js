const root = 'https://raw.githubusercontent.com/poyo-sashik/Crazy-CHEZZZIki/main/';
const pattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
export function newer(a, b) {
  if (typeof a !== 'string' || !pattern.test(a) || !pattern.test(b)) return false;
  const parts = b.split('.');
  for (const [i, n] of a.split('.').entries())
    if (n !== parts[i]) return Number(n) > Number(parts[i]);
  return false;
}
export async function checksum(data) {
  const native = globalThis.webkit?.messageHandlers?.chezzHash;
  if (native) return native.postMessage(data);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}
export function unpack(html) {
  const tag = '<script type="application/json" id="chezz-package">';
  const i = html.indexOf(tag),
    j = html.indexOf('</script>', i);
  if (i < 0 || j <= i) throw Error('package');
  return html.slice(i + tag.length, j);
}
export async function validate(candidate) {
  const { data, version, sha256 } = candidate;
  if (
    typeof data !== 'string' ||
    data.length > 1500000 ||
    !newer(version, '0.0.0') ||
    (await checksum(data)) !== sha256
  )
    throw Error('checksum');
  const payload = JSON.parse(data);
  if (
    payload.version !== version ||
    !['body', 'style', 'script'].every(
      (k) => typeof payload[k] === 'string' && payload[k].length > 0,
    )
  )
    throw Error('content');
  return payload;
}
export async function download(path) {
  const native = window.webkit?.messageHandlers?.chezzDownload;
  if (native) return native.postMessage(path);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(root + path, {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: controller.signal,
    });
    if (!response.ok) throw Error('offline');
    const text = await response.text();
    if (text.length > 2000000) throw Error('size');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}
export async function check(version, blocked, read = download) {
  const { format, version: next, sha256 } = JSON.parse(await read('updates/stable.json'));
  if (
    format !== 1 ||
    typeof sha256 !== 'string' ||
    !/^[a-f0-9]{64}$/.test(sha256) ||
    !newer(next, '0.0.0')
  )
    throw Error('manifest');
  if (!newer(next, version)) return null;
  if (sha256 === blocked) throw Error('blocked');
  const data = unpack(await read('versions/' + next + '/index.html'));
  const candidate = { data, version: next, sha256 };
  await validate(candidate);
  return candidate;
}
