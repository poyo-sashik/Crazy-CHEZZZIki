import { conclude } from './classes.js';
import { all, col, row, dist, piecesOf, put, record, side, squareName } from './board.js';
import { pick } from './random.js';

// Волна прыгает буквой Г. Считаем первый момент прибытия в каждую клетку.
// Номера волн сохраняются независимо от движений королей.
const jumps = all.map((i) =>
  all.filter((j) => Math.abs(col(i) - col(j)) * Math.abs(row(i) - row(j)) === 2),
);
export const firstWave = (origin) => jumps[origin].slice();
function arrivalTimes(origin) {
  const times = all.map(() => Infinity);
  times[origin] = 0;
  const queue = [origin];
  for (const i of queue) {
    for (const j of jumps[i])
      if (times[j] === Infinity) {
        times[j] = times[i] + 1;
        queue.push(j);
      }
  }
  return times;
}

function offerings(game) {
  if (game.reply || game.challenge !== undefined || game.roles?.[game.color] !== 'khan') return [];
  if (game.bout || game.duel || game.khan || game.round > 3 || game.win !== null) return [];
  return piecesOf(game, game.color).filter((i) => game.board[i].kind !== 'K');
}
function beginKhan(game, origin) {
  if (!offerings(game).includes(origin)) throw new RangeError('Нельзя вызвать табун с этой клетки');
  const caller = game.color;
  game.khan = { caller, origin, times: arrivalTimes(origin), wave: 1 };
  game.rule = '';
  game.doubles = [false, false];
  game.last = [origin];
  game.color = 1 - caller;
  put(game, origin, caller, 'N');
  record(game, side[caller] + ' · Дебют Чингисхана с ' + squareName(origin), 'event');
}
function incoming(game) {
  const { times, wave } = game.khan;
  return game.win === null ? all.filter((i) => times[i] === wave) : [];
}
function escapes(game, from) {
  const { wave, times } = game.khan;
  if (game.win !== null || game.board[from]?.kind !== 'K' || game.board[from].color !== game.color)
    return [];
  // Встать можно на замершую фигуру любого цвета. Уже накрытые клетки закрыты.
  return all.filter((i) => dist(i, from) === 1 && times[i] >= wave && game.board[i]?.kind !== 'K');
}
function flightActions(game) {
  if (game.win !== null) return [];
  const from = piecesOf(game, game.color, 'K')[0];
  return [...escapes(game, from), from].map((to) => ({ from, to }));
}

// Сначала убегает соперник, затем инициатор. Удар проверяется одновременно.
// При одновременном попадании табун предаёт призвавшего его игрока.
function flee(game, { from, to }) {
  if (!flightActions(game).some((a) => a.from === from && a.to === to))
    throw new RangeError('Недоступный шаг короля');
  const { caller, times, wave } = game.khan;
  const color = game.color;
  if (from !== to) {
    game.board[to] = game.board[from];
    game.board[from] = null;
  }
  game.last = [from, to];
  record(
    game,
    side[color] + (from === to ? ' остаются на ' : ' → ') + squareName(to),
    color ? 'black' : 'white',
  );
  game.color = 1 - color;
  if (color !== caller) return [];
  const hit = incoming(game);
  const caught = [0, 1].filter((c) => hit.includes(piecesOf(game, c, 'K')[0]));
  for (const i of hit) put(game, i, caller, 'N');
  record(game, 'Волна ' + wave + ' · клеток под ударом — ' + hit.length, 'event');
  if (!caught.length) {
    game.khan.wave++;
    return hit;
  }
  game.khan.caught = caught;
  const hiddenDraw = caught.length === 2 && game.roles?.[1 - caller] === 'mask';
  conclude(
    game,
    hiddenDraw ? 2 : 1 - (caught.length === 2 ? caller : caught[0]),
    'Погоня завершена.',
  );
  record(
    game,
    caught.length === 2
      ? 'Оба под копытами! Табун сменил хозяина.'
      : side[caught[0]] + ' попали под копыта.',
    'event',
  );
  // После исхода остаток доски заполняется в том же порядке. Все 64 коня у победителя.
  for (const i of all) if (times[i] > wave || game.win !== caller) put(game, i, game.win, 'N');
  game.last = [];
  record(game, side[game.win] + ' забрали весь табун!', 'event');
  return hit;
}

function chooseEscape(game) {
  const { times, wave } = game.khan;
  const panic = Math.random() < (game.color === game.khan.caller ? 0.35 : 0.6);
  let best = -Infinity,
    candidates = [];
  for (const action of flightActions(game)) {
    const i = action.to;
    // Не лезем под ближайшую волну, ищем пути отхода и на следующий ход.
    const options = all.filter((j) => dist(i, j) <= 1 && times[j] > wave + 1).length;
    const score =
      (times[i] > wave ? 100 : 0) + (panic ? 0 : Math.min(times[i] - wave, 2) + options);
    if (score > best) {
      best = score;
      candidates = [];
    }
    if (score === best) candidates.push(action);
  }
  return pick(candidates);
}

export { arrivalTimes, offerings, beginKhan, incoming, escapes, flightActions, flee, chooseEscape };
