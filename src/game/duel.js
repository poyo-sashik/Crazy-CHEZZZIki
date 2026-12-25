import { conclude } from './classes.js';
import { dist, line, ring, side, piecesOf, material, free, put, record } from './board.js';

function canShoot(game) {
  return game.duel && line(piecesOf(game, 0)[0], piecesOf(game, 1)[0]);
}
function startDuel(game) {
  let whiteScore = material(game, 0),
    blackScore = material(game, 1);
  game.bonus = '';
  game.duel = true;
  game.rule = '';
  game.hp = [2 + (whiteScore > blackScore), 2 + (blackScore > whiteScore)];
  if (game.extra) for (const c of [0, 1]) game.hp[c] += game.extra[c];
  for (const c of [0, 1])
    if (game.roles?.[c] === 'peter' && game.doubles[c] && game.secrets[c] !== null) {
      game.hp[c]++;
      record(game, side[c] + ' · Пётр I сохранил тайну и получил +1 жизнь.', 'event');
    }
  game.doubles = [false, false];
  if (game.secrets) game.secrets = [null, null];
  game.edge = 0;
  game.round = 1;
  game.color = game.duelFirst = 0;
  game.last = [];
  game.board.fill(null);
  put(game, 60, 0, 'K');
  put(game, 3, 1, 'K');
  record(
    game,
    'Дуэль! ' +
      (whiteScore === blackScore
        ? 'Силы равны.'
        : side[+(blackScore > whiteScore)] + ' получают +1 жизнь.'),
    'event',
  );
}
function checkWinner(game) {
  if (!game.duel) return false;
  if (game.hp[0] > 0 && game.hp[1] > 0) return false;
  const winner = game.hp[0] <= 0 ? (game.hp[1] <= 0 ? 2 : 1) : 0;
  conclude(game, winner, winner === 2 ? 'Оба сгорели!' : side[winner] + ' победили в дуэли!');
  return true;
}
function shrinkArena(game) {
  game.edge++;
  for (let color = 0; color < 2; color++) {
    let i = piecesOf(game, color)[0];
    if (ring(i) >= game.edge) continue;
    let dest = free(game)
      .filter((q) => ring(q) >= game.edge)
      .sort((a, b) => dist(i, a) - dist(i, b))[0];
    game.hp[color]--;
    game.board[dest] = game.board[i];
    game.board[i] = null;
  }
  record(
    game,
    'Край сгорел. Осталось ' + (8 - game.edge * 2) + ' × ' + (8 - game.edge * 2) + '.',
    'event',
  );
  checkWinner(game);
}

export { canShoot, startDuel, checkWinner, shrinkArena };
