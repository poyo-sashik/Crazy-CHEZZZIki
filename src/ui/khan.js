import { all, piecesOf, squareName, side } from '../game/board.js';
import { incoming } from '../game/khan.js';
import { piece } from './art.js';
import { $, cells, reduce } from './dom.js';
import { delay, effect } from './effects.js';

// Выбор жертвы не тратит ход, пока игрок не нажал на фигуру.
export function renderOpening(ui, myMove, render, showMoves) {
  const button = $('moveMenu'),
    g = ui.game;
  button.hidden = !!(g.bout || g.challenge !== undefined || g.win !== null);
  button.disabled = !myMove();
  button.textContent = ui.offering || ui.inspect || ui.usingPower ? 'Отмена' : 'Выбрать ход';
  button.setAttribute('aria-pressed', String(ui.offering || ui.inspect || ui.usingPower));
  button.onclick = () => {
    if (!ui.offering && !ui.inspect && !ui.usingPower) return showMoves();
    ui.usingPower = false;
    ui.offering = ui.inspect = false;
    ui.selected = -1;
    render();
  };
}

export function renderHerd(ui, myMove, play, result) {
  const g = ui.game,
    k = g.khan,
    ended = g.win !== null;
  const choosing = ui.offering;
  const count = choosing ? 0 : ended ? 64 : k.times.filter((t) => t < k.wave).length;
  const danger = !choosing && !ended && incoming(g).includes(piecesOf(g, g.color, 'K')[0]);
  $('hint').textContent = choosing
    ? 'Выбери свою фигуру в жертву'
    : ended
      ? 'Все 64 клетки заняты конями'
      : ui.locked
        ? 'Топот всё ближе…'
        : danger
          ? 'Беги! Ты под ударом.'
          : 'Шагни королём или останься';
  $('forecast').innerHTML =
    '<div class="tag">' +
    (choosing
      ? 'Вместо хода · Раунды 1–3'
      : ended
        ? 'Табун захватил доску'
        : 'Волна ' + k.wave + ' · Старт с ' + squareName(k.origin)) +
    '</div>' +
    '<div class="art">' +
    piece('N', choosing ? g.color : ended ? g.win : k.caller) +
    '</div><h2>' +
    (choosing ? 'Дебют Чингисхана' : count + ' из 64 коней') +
    '</h2><p>' +
    (choosing
      ? 'Наведи на фигуру, чтобы увидеть первую волну. Нажми на неё, чтобы сменить класс и вызвать табун.'
      : ended
        ? side[g.win] + ' забрали табун. Королей больше нет.'
        : 'Штриховка — следующая волна. Оба короля делают по шагу, потом скачут кони.') +
    '</p>';
  const power = $('power');
  power.className = 'card';
  power.innerHTML =
    '<div class="tag">' +
    (choosing ? 'После выбора фигуры' : ended ? 'Итоги' : 'Табун вызвали · ' + side[k.caller]) +
    '</div><h2>' +
    (choosing ? 'Рискнёшь?' : ended ? 'И-го-го!' : 'Спасай короля') +
    '</h2><p>' +
    (choosing
      ? 'Кони скачут буквой Г. Чьего короля накроет первым, тот проиграл. Если обоих — проиграешь ты.'
      : ended
        ? ending(g)
        : 'Можно вытеснять фигуры. Если накроет обоих, проиграет тот, кто вызвал табун.') +
    '</p><button class="btn hot" id="use">' +
    (choosing
      ? 'Отменить'
      : ended
        ? 'Итоги партии'
        : ui.vsBot && g.color
          ? 'Бот думает…'
          : 'Остаться на месте') +
    '</button>';
  $('use').disabled = ui.locked || (!ended && !myMove());
  $('use').onclick = () => {
    if (choosing) return $('moveMenu').click();
    if (ended) return result();
    const from = piecesOf(g, g.color, 'K')[0];
    play({ from, to: from });
  };
}

export function ending(g) {
  if (g.reason && g.reason !== 'Погоня завершена.') return g.reason;
  const k = g.khan;
  return (
    'Волна ' +
    k.wave +
    '. ' +
    (k.caught.length === 2
      ? 'Накрыло обоих. Табун предал того, кто его вызвал.'
      : g.win === k.caller
        ? 'Вражеский король теперь тоже конь.'
        : 'Табун затоптал короля, который его вызвал.')
  );
}

export async function animateHerd(game, action, hit, current) {
  if (!hit.length || reduce) return;
  const { times, wave } = game.khan;
  const ended = game.win !== null;
  // Пока интерфейс заблокирован, показываем рост табуна до края, даже после гибели короля.
  const groups = ended
    ? [
        hit,
        ...Array.from({ length: Math.max(...times) - wave }, (_, i) =>
          all.filter((j) => times[j] === wave + i + 1),
        ),
        ...(game.win !== game.khan.caller ? [all.filter((i) => times[i] < wave)] : []),
      ]
    : [hit];
  if (action.from !== undefined && action.from !== action.to) {
    cells[action.from].querySelector('svg')?.remove();
    cells[action.to].querySelector('svg')?.remove();
    cells[action.to].insertAdjacentHTML('beforeend', piece('K', game.khan.caller));
  }
  for (const group of groups) {
    for (const i of group) {
      const cell = cells[i];
      cell.classList.remove('warn', 'sel', 'go');
      cell.querySelector('i')?.remove();
      cell.querySelector('svg')?.remove();
      const svg = piece('N', game.board[i].color);
      effect(
        i,
        svg,
        [
          { transform: 'translateY(-42%) scale(.2) rotate(-18deg)' },
          { transform: 'scale(1.08)', offset: 0.7 },
          { transform: 'scale(.9)' },
        ],
        180,
      );
    }
    await delay(185);
    if (!current()) return;
    for (const i of group)
      cells[i].insertAdjacentHTML('beforeend', piece('N', game.board[i].color));
    if (ended) {
      await delay(90);
      if (!current()) return;
    }
  }
}

// Конница стягивается с поля к настоящему королю под чужим цветом.
export async function animateAmbush(game, ability, current) {
  const target = game.ambush;
  if (reduce || target === undefined) return;
  const count = ability === 'khan' ? 64 : 8;
  const starts = all
    .filter((i) => i !== target)
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target))
    .slice(0, count);
  for (const i of starts) {
    const dx = ((target % 8) - (i % 8)) * 100,
      dy = (Math.floor(target / 8) - Math.floor(i / 8)) * 100;
    effect(
      i,
      piece('N', 1 - game.win),
      [
        { transform: 'scale(0.1)', opacity: 0 },
        { transform: 'scale(.96)', opacity: 1, offset: 0.24 },
        { transform: 'translate(' + dx + '%,' + dy + '%) rotate(140deg) scale(.05)', opacity: 0 },
      ],
      650 + (i % 7) * 39,
    );
  }
  await delay(760);
  if (!current()) return;
  effect(
    target,
    piece('K', game.win),
    [
      { transform: 'scale(.4)' },
      { transform: 'scale(1.45)', offset: 0.6 },
      { transform: 'scale(1)' },
    ],
    340,
  );
  await delay(320);
}
