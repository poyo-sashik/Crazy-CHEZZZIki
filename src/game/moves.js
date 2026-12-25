import { classActions, cavalry } from './classes.js';
import { escapes, flightActions, offerings } from './khan.js';
import { all, col, row, at, dist, ring, piecesOf, free, put, promotePawns } from './board.js';
import { areaOfEffect, targets, damageZone } from './abilities.js';
import { canShoot } from './duel.js';

const orth = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ],
  diag = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  dirs = orth.concat(diag),
  knight = orth.flatMap(([x, y]) => [
    [x * 2 + y, y * 2 + x],
    [x * 2 - y, y * 2 - x],
  ]);
function moves(game, i) {
  if (game.challenge !== undefined) return [];
  if (game.reply) return game.reply.filter((a) => a.from === i).map((a) => a.to);
  let board = game.board,
    p = board[i],
    out = [];
  if (game.bout || !p || p.color !== game.color || game.win !== null) return out;
  if (game.khan) return escapes(game, i);
  if (game.duel) return all.filter((j) => ring(j) >= game.edge && !board[j] && dist(i, j) <= 2);
  if (p.kind === 'N' && cavalry(game.roles?.[p.color]))
    return all.filter((j) => board[j]?.color !== p.color);
  let kind = game.rule === 'chicken' ? 'N' : p.kind,
    x = col(i),
    y = row(i);
  if (kind === 'P') {
    let dy = p.color ? 1 : -1;
    for (let r = 1; r <= 2; r++) {
      let q = at(x, y + r * dy);
      if (q < 0 || board[q]) break;
      out.push(q);
    }
    for (let [a, z] of diag) {
      let q = at(x + a, y + z);
      if (board[q] && board[q].color !== p.color) out.push(q);
    }
  } else
    for (let [a, z] of kind === 'N' ? knight : kind === 'B' ? diag : kind === 'R' ? orth : dirs) {
      for (let r = 1; r <= (kind === 'K' || kind === 'N' ? 1 : 7); r++) {
        let q = at(x + a * r, y + z * r);
        if (q < 0) break;
        if (!board[q] || board[q].color !== p.color) out.push(q);
        if (board[q]) break;
      }
    }
  if (game.rule === 'warp') return [...new Set(out.concat(free(game)))];
  return out;
}
function actions(game, includeOpening = true) {
  if (game.win !== null) return [];
  if (game.reply) return game.reply;
  if (game.challenge !== undefined) return classActions(game);
  if (game.bout) return [];
  if (game.khan) return flightActions(game);
  let a = [];
  if (game.win !== null) return a;
  for (let from of piecesOf(game, game.color))
    for (let to of moves(game, from)) a.push({ from, to });
  if (canShoot(game))
    a.push({
      ability: 'shot',
      from: piecesOf(game, game.color)[0],
      to: piecesOf(game, 1 - game.color)[0],
    });
  if (!game.duel && !game.cooldown[game.color]) {
    let ability = game.items[game.color],
      list = targets(game, ability);
    if (ability === 'rock' || ability === 'kidnap') {
      for (let from of list)
        for (let to of targets(game, ability, from)) a.push({ ability, from, to });
    } else
      for (let to of list)
        if (ability === 'wall' ? col(to) === 0 : ability === 'laser' ? row(to) === 0 : true)
          a.push({ ability, to });
  }
  if (includeOpening) a.push(...classActions(game));
  if (includeOpening) for (const to of offerings(game)) a.push({ ability: 'khan', to });
  return a.length ? a : [{ ability: 'pass' }];
}

// Применяем эффект без смены хода. Бот вызывает эту функцию на копии позиции.
function execute(game, { from, to, ability }) {
  let board = game.board,
    color = game.color,
    hit = [],
    victim = board[to];
  if (ability === 'pass') return [];
  if (ability === 'shot') {
    game.hp[1 - color]--;
    return [to];
  }
  if (!ability || ability === 'rock' || ability === 'kidnap') {
    board[to] = board[from];
    board[from] = null;
    if (victim) {
      hit = [to];
      if (game.rule === 'blast') {
        hit = areaOfEffect('horse', to);
        for (let i of hit) board[i] = null;
      }
    }
  } else if (ability === 'flip') board[to].color = color;
  else if (ability === 'rise') put(game, to, color, 'Q');
  else if (ability === 'wall') {
    for (let i of areaOfEffect(ability, to)) if (!board[i]) put(game, i, color, 'R');
  } else if (ability === 'horse') {
    for (let i of areaOfEffect(ability, to))
      if (board[i] && board[i].kind !== 'K') {
        board[i].kind = 'N';
        board[i].color = color;
      }
  } else {
    hit = damageZone(game, ability, to);
    for (let i of hit) board[i] = null;
  }
  promotePawns(game);
  return hit;
}

export { moves, actions, execute };
