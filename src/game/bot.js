import { openingMove } from './tyson.js';
import { classActions, king, secretSquare, suspects } from './classes.js';
import { pick } from './random.js';
import { chooseEscape, offerings, arrivalTimes } from './khan.js';
import { all, line, dist, ring, pieceValue, piecesOf, material } from './board.js';
import { moves, actions, execute } from './moves.js';

// Оценка путей отхода до последней волны. Важнее пережить лишнюю волну,
// чем получить несколько дополнительных клеток на первом шаге.
function herdScore(g, origin) {
  const times = arrivalTimes(origin);
  function refuge(c) {
    let cells = [king(g, c)],
      score = 0;
    for (let wave = 1; cells.length; wave++) {
      cells = all.filter((i) => times[i] > wave && cells.some((j) => dist(i, j) <= 1));
      if (cells.length) score += 100 + cells.length;
    }
    return score;
  }
  return refuge(g.color) - refuge(1 - g.color);
}
// Бот оценивает материал, угрозу события и положение королей на один ход вперёд.
function chooseAction(game) {
  if (game.reply) return pick(game.reply);
  if (game.challenge !== undefined) return { ability: Math.random() < 0.5 ? 'accept' : 'decline' };
  if (game.bout) return;
  const challenge = game.color === 1 && game.firstPawn === 36 && openingMove(game);
  if (challenge) return challenge;
  if (game.khan) return chooseEscape(game);
  const role = game.roles?.[game.color];
  // Бот знает свой класс и свои секреты, но не видит выбор противника.
  if (role && !game.duel) {
    const c = game.color;
    const power = classActions(game).find((a) => a.ability !== 'inspect');

    if (
      !game.inspected[c] &&
      game.trail?.color === c &&
      game.board[game.trail.to]?.color === c &&
      game.board[game.trail.to].kind !== 'K'
    )
      return { ability: 'inspect', to: game.trail.to };
    if (
      (role === 'khan' || role === 'eight' || game.items[c] === 'horse') &&
      !game.inspected[c] &&
      Math.random() < 0.46
    ) {
      const to = pick(suspects(game, c));
      if (to !== undefined) return { ability: 'inspect', to };
    }
    if (power && (role !== 'pushkin' || game.round >= 2)) return power;
    // Дебют общий. Бот редко рискует сменить класс и только при выгодной волне.
    const origins = offerings(game);
    if (origins.length && Math.random() < 0.1) {
      const best = origins
        .map((to) => ({ to, score: herdScore(game, to) }))
        .sort((a, b) => b.score - a.score)[0];
      if (best.score > 0) return { ability: 'khan', to: best.to };
    }
  }
  let color = game.color,
    options = actions(game, false),
    risk = Math.random() < (game.vsBot && game.color === 1 ? 0.42 : 0.3),
    best = -1e9,
    chosen,
    delta = (x) => material(x, color) - material(x, 1 - color);
  for (let a of options) {
    let x = {
        ...game,
        board: game.board.map((v) => v && { ...v }),
        hp: game.hp && game.hp.slice(),
      },
      score = 0;
    execute(x, a);
    if (game.duel) {
      let me = piecesOf(x, color)[0],
        you = piecesOf(x, 1 - color)[0];
      score =
        (a.ability ? 75 : 0) -
        (line(me, you) ? (risk ? -5 : 10) : 0) +
        ring(me) * 2 +
        (game.round % 2 === 0 && ring(me) <= game.edge && game.edge < 3 ? -13 : 0) +
        Math.random() * 6;
    } else {
      score = delta(x) + Math.random() * (risk ? 13 : 5) - (a.ability ? 3 : 0);
      if (game.event.type !== 'twist' && game.event.type !== 'train')
        for (let i of game.event.squares)
          if (x.board[i])
            score +=
              (x.board[i].color === color ? -1 : 1) *
              pieceValue[x.board[i].kind] *
              (color ? 0.97 : 0.38);
      if (!piecesOf(x, 1 - color, 'K').length)
        score += role === 'mask' ? (piecesOf(x, color, 'K').length ? -200 : 400) : 120;
      if (role === 'peter' && a.from === secretSquare(game, color) && !a.ability)
        score += (color ? a.to >= 56 : a.to < 8) ? 250 : 13;
      if (role === 'peter' && secretSquare(game, color) >= 0 && secretSquare(x, color) < 0)
        score -= 500;
      if (role === 'napoleon' && x.board[a.to]?.color === color && (color ? a.to >= 32 : a.to < 32))
        score += 16;
      if (role === 'trojan' && secretSquare(game, color) >= 0 && secretSquare(x, color) < 0)
        score -= 500;
      if (role === 'mask' && a.from === king(game, color) && !a.ability) {
        const z = king(x, 1 - color);
        if (z !== undefined) score += 16 - 2 * dist(a.to, z);
      }
      if (!piecesOf(x, color, 'K').length) score -= 150;
      if (a.to !== undefined && x.board[a.to] && x.board[a.to].color === color) {
        score += ring(a.to) * 0.35;
        const enemyKing = piecesOf(x, 1 - color, 'K')[0];
        if (enemyKing !== undefined && moves(x, a.to).includes(enemyKing)) score += 3;
      }
    }
    if (score > best) {
      best = score;
      chosen = a;
    }
  }
  return chosen;
}

export { chooseAction };
