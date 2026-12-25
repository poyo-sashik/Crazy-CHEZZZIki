import { newer, validate, check } from './updates.js';
const key = 'crazy-chezz.updates.v1';
const bundled = JSON.parse(document.getElementById('chezz-package').textContent);
const canCheck = window.crypto?.subtle || window.webkit?.messageHandlers?.chezzHash;
let storage;
try {
  storage = window.localStorage;
  storage.setItem(key + '.probe', '1');
  storage.removeItem(key + '.probe');
} catch {
  storage = null;
}
const get = (name) => storage?.getItem(key + '.' + name);
const put = (name, value) => storage.setItem(key + '.' + name, value);
const drop = (name) => storage.removeItem(key + '.' + name);
let status = '',
  active = bundled,
  busy = false,
  pending = false;
function display(s) {
  status = s;
  const b = document.getElementById('updateStatus');
  if (b) {
    b.textContent = 'v' + active.version + ' · ' + s;
    b.disabled = busy || !storage || pending;
  }
}
async function refresh() {
  if (busy || pending) return;
  if (!storage) return display('Сохранение недоступно');
  if (!canCheck) return display('Проверка недоступна');
  busy = true;
  display('Проверяю обновления…');
  try {
    const candidate = await check(active.version, get('blocked'));
    if (candidate) {
      put('next', JSON.stringify(candidate));
      pending = true;
      display('v' + candidate.version + ' при следующем запуске');
    } else display('Обновлений нет');
  } catch (e) {
    display(
      e.message === 'blocked'
        ? 'Возврат к рабочей версии'
        : e.message === 'checksum'
          ? 'Ошибка проверки файла'
          : 'Проверить ещё раз',
    );
  } finally {
    busy = false;
    display(status);
  }
}
window.chezzUpdates = {
  refresh,
  attach() {
    const button = document.getElementById('updateStatus');
    if (button) {
      button.onclick = refresh;
      display(status);
    }
  },
};
async function read(name) {
  try {
    const raw = get(name);
    if (!raw) return null;
    const candidate = JSON.parse(raw);
    if (!newer(candidate.version, active.version) || candidate.sha256 === get('blocked')) {
      drop(name);
      return null;
    }
    const payload = await validate(candidate);
    return { candidate, payload };
  } catch {
    drop(name);
    return null;
  }
}
async function start() {
  let trial, stable;
  if (storage && canCheck) {
    try {
      const failed = get('launching');
      if (failed) {
        drop('launching');
        put('blocked', failed);
      }
      stable = await read('stable');
      if (stable) active = stable.payload;
      trial = await read('next');
      if (trial) active = trial.payload;
      if (active !== bundled) put('launching', (trial || stable).candidate.sha256);
    } catch {
      storage = null;
      active = bundled;
      trial = null;
    }
  }
  const current = trial ? 'next' : 'stable';
  document.getElementById('game-style').textContent = active.style;
  document.body.innerHTML = active.body;
  const script = document.createElement('script');
  script.textContent = active.script;
  document.body.appendChild(script);
  if (!document.getElementById('start') || document.querySelectorAll('#board .sq').length !== 64) {
    if (active !== bundled) {
      drop(current);
      location.reload();
      return;
    }
    throw Error('startup');
  }
  if (storage) {
    drop('launching');
    if (trial) {
      try {
        put('stable', JSON.stringify(trial.candidate));
        drop('next');
        drop('blocked');
      } catch {
        display('Мало места для обновления');
        return;
      }
    }
  }
  refresh();
}
start().catch(() => {
  document.body.textContent = 'Не удалось запустить Crazy Chezz. Открой игру ещё раз.';
});
