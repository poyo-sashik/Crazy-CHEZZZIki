import { col, row, side, squareName } from '../game/board.js';
import { cpuInput, tickBout } from '../game/sparring.js';
import { $, cells, reduce, overlay } from './dom.js';
import { delay } from './effects.js';
import { arenaScenery, paintRing } from './ring-art.js';

const codes = [
  ['KeyA', 'KeyD', 'KeyS', 'KeyF', 'KeyG', 'KeyH'],
  ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyJ', 'KeyK', 'KeyL'],
];
const keys = [
  ['A', 'D', 'S', 'F', 'G', 'H'],
  ['←', '→', '↓', 'J', 'K', 'L'],
];
const labels = ['Влево', 'Вправо', 'Блок', 'Джеб', 'Кик', 'Бросок'];

// Собираем зрителей в круг, не меняя шахматную позицию.
export async function gatherCrowd(game) {
  if (reduce) return;
  const pair = game.bout.squares;
  const audience = game.board
    .map((p, i) => (p && !pair.includes(i) ? i : -1))
    .filter((i) => i >= 0);
  const angle = (i) => Math.atan2(row(i) - 3.5, col(i) - 3.5);
  audience.sort((i, j) => angle(i) - angle(j));
  for (const [j, i] of [...audience, ...pair].entries()) {
    const spectator = j < audience.length;
    const a = (j * 2 * Math.PI) / audience.length - Math.PI;
    const x = spectator ? 3.5 + 3.26 * Math.cos(a) : i === pair[0] ? 2.67 : 4.33;
    const y = spectator ? 3.5 + 3.26 * Math.sin(a) : 3.5;
    const move =
      'translate(' +
      ((x - col(i)) * 100) / 0.9 +
      '%, ' +
      ((y - row(i)) * 100) / 0.9 +
      '%) scale(' +
      (spectator ? 0.83 : 1.55) +
      ')';
    const el = cells[i];
    el.querySelector('svg').animate([{ transform: 'none' }, { transform: move }], {
      duration: 540,
      delay: spectator ? j * 9 : 0,
      fill: 'forwards',
      easing: 'ease-in-out',
    });
    el.classList.add('gather');
  }
  await delay(1110);
}
export function clearCrowd() {
  for (const el of cells) {
    if (el.classList.contains('gather')) {
      for (const a of el.querySelector('svg').getAnimations()) a.cancel();
      el.classList.remove('gather');
    }
  }
}
function controls(i) {
  return (
    '<div class="pad" aria-label="' +
    side[i] +
    '">' +
    labels
      .map(
        (label, j) =>
          '<button data-code="' + codes[i][j] + '"><b>' + keys[i][j] + '</b>' + label + '</button>',
      )
      .join('') +
    '</div>'
  );
}

export function startSparring(game, onReturn) {
  const b = game.bout;
  const section = $('sparring');
  const boardView = $('chess');
  const vsBot = game.vsBot;
  section.innerHTML =
    '<div id="ring">' +
    arenaScenery(game) +
    '<canvas id="fighters" width="1280" height="1280" aria-label="Спарринг двух пешек"></canvas></div>' +
    '<aside><div class="fight-title"><div class="tag">Спарринг · ' +
    b.squares.map(squareName).join(' × ') +
    '</div><h2>Дебют Майка Тайсона</h2></div>' +
    '<div class="card move-card"><div class="tag">Белые · Красные перчатки</div>' +
    controls(0) +
    '</div>' +
    (vsBot
      ? '<div class="card fight-tip"><div class="tag">Против бота</div><h2>Не стой в углу!</h2><p>Кик бьёт издалека. Вплотную бросок пробивает блок. Жёлтая полоса — запас сил. Отдохни между ударами.</p></div>'
      : '<div class="card move-card"><div class="tag">Чёрные · Синие перчатки</div>' +
        controls(1) +
        '</div>') +
    '<div class="fight-actions"><p id="decision" aria-live="polite"></p><button class="btn hot" id="gong"></button></div></aside>';
  boardView.hidden = true;
  section.hidden = false;
  const canvas = $('fighters'),
    button = $('gong');
  const held = new Set(),
    buffer = new Map();
  let mode = 'ready',
    frame = 0,
    last = 0,
    elapsed = 0;
  function draw() {
    paintRing(canvas, b, mode);
  }
  function resetKeys() {
    held.clear();
    buffer.clear();
    for (const el of section.querySelectorAll('.pressed')) el.classList.remove('pressed');
  }
  function setMode(next) {
    cancelAnimationFrame(frame);
    resetKeys();
    mode = next;
    section.dataset.mode = mode;
    const result =
      b.winner === null
        ? ''
        : b.winner === 2
          ? 'Ничья. Обе пешки остаются.'
          : side[b.winner] +
            ' победили! На ' +
            squareName(b.squares[b.winner]) +
            ' появится ферзь.';
    $('decision').textContent =
      mode === 'done'
        ? result
        : mode === 'ready'
          ? 'Победитель станет ферзём. У вас 30 секунд.'
          : mode === 'paused'
            ? 'Бой остановлен.'
            : 'До нокаута или по здоровью. Бросок пробивает блок.';
    button.textContent = {
      ready: 'Начать бой',
      playing: 'Пауза',
      paused: 'Продолжить',
      done: 'Вернуться на доску',
    }[mode];
    if (mode === 'done' && !reduce) {
      const start = performance.now();
      const endFrame = (now) => {
        const t = Math.max(0, Math.min(1, (now - start) / 430));
        paintRing(canvas, b, mode, t);
        if (t < 1) frame = requestAnimationFrame(endFrame);
      };
      frame = requestAnimationFrame(endFrame);
    } else draw();
    if (mode === 'playing') {
      last = performance.now();
      elapsed = 0;
      frame = requestAnimationFrame(loop);
    }
  }
  function control(i) {
    const [left, right, guard, ...attacks] = codes[i];
    const pressed = (k) => held.has(k) || (buffer.get(k) || 0) > b.tick;
    const n = attacks.findIndex(pressed);
    if (n >= 0 && !b.players[i].attack && !b.players[i].stun) buffer.delete(attacks[n]);
    return {
      move: Number(pressed(right)) - Number(pressed(left)),
      guard: pressed(guard),
      attack: ['jab', 'kick', 'throw'][n],
    };
  }
  function loop(now) {
    if (mode !== 'playing') return;
    if (!overlay.hidden || document.hidden) return setMode('paused');
    elapsed += Math.max(0, Math.min(100, now - last));
    last = now;
    while (elapsed >= 1000 / 60) {
      tickBout(b, [control(0), vsBot ? cpuInput(b) : control(1)]);
      elapsed -= 1000 / 60;
      if (b.winner !== null) return setMode('done');
    }
    draw();
    frame = requestAnimationFrame(loop);
  }
  function press(code, down) {
    const el = section.querySelector('[data-code="' + code + '"]');
    if (!el || mode !== 'playing') return;
    if (down) {
      held.add(code);
      buffer.set(code, b.tick + 5);
    } else held.delete(code);
    el.classList.toggle('pressed', down);
  }
  for (const el of section.querySelectorAll('[data-code]')) {
    el.onpointerdown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      press(el.dataset.code, true);
    };
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        () => press(el.dataset.code, false);
  }
  function toggle() {
    if (!overlay.hidden) return;
    if (mode === 'done') {
      stop();
      onReturn();
    } else setMode(mode === 'playing' ? 'paused' : 'playing');
  }
  button.onclick = toggle;
  function key(e) {
    if (e.defaultPrevented || !overlay.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    if (![...codes[0], ...codes[1], 'Space', 'Escape'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'Escape') {
      if (e.type === 'keydown' && (e.code === 'Space' || mode === 'playing' || mode === 'paused'))
        toggle();
      return;
    }
    press(e.code, e.type === 'keydown');
  }
  function pause() {
    if (mode === 'playing') setMode('paused');
  }
  function stop() {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', key);
    window.removeEventListener('keyup', key);
    window.removeEventListener('blur', pause);
    document.removeEventListener('visibilitychange', pause);
    section.innerHTML = '';
    section.hidden = true;
    boardView.hidden = false;
  }
  window.addEventListener('keydown', key);
  window.addEventListener('keyup', key);
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', pause);
  setMode('ready');
  return { stop, pause };
}
