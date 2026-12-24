import { checkFaceoff } from './tyson.js';
import { beginKhan, flee, offerings } from './khan.js';
import { all, at, squareName, ring, names, side, piecesOf, free, put, record } from './board.js';
import { pick, shuffle } from './random.js';
import { events, forecast, resolveEvent } from './events.js';
import { weapons, drawAbility } from './abilities.js';
import {
  assignClasses,
  secretSquare,
  resolveSecretLoss,
  conclude,
  labels,
  classActions,
  intercept,
  useClass,
  king,
} from './classes.js';

import { execute, moves } from './moves.js';
import { startDuel, checkWinner, shrinkArena } from './duel.js';

function newGame(setup = 'pawns', roles = null) {
  let game = {
    board: all.map(() => null),
    lastId: 0,
    round: 1,
    color: 0,
    duel: false,
    win: null,
    doubles: [true, true],
    log: [],
    events: [],
    deck: [],
    items: [],
    cooldown: [0, 0],
    rule: '',
    last: [],
    setup,
  };
  for (let color = 0; color < 2; color++) {
    for (let i = 0; i < 8; i++) {
      if (setup === 'classic') {
        put(game, at(i, color ? 0 : 7), color, 'RNBQKBNR'[i]);
        put(game, at(i, color ? 1 : 6), color, 'P');
      } else
        for (let j = 0; j < 3; j++) {
          let y = color ? j : 7 - j;
          if ((i + y) % 2) put(game, at(i, y), color, j === 0 && i === (color ? 3 : 4) ? 'K' : 'P');
        }
    }
  }
  if (roles) assignClasses(game, roles);
  game.items = shuffle(['bomb', 'horse', 'wall', 'rise', 'flip', 'kidnap']).slice(0, 2);
  forecast(game);
  return game;
}
function restoreKings(game) {
  let list = [];
  for (let color = 0; color < 2; color++)
    if (
      (game.doubles[color] ||
        (game.roles?.[color] === 'peter' && secretSquare(game, color) >= 0)) &&
      !piecesOf(game, color, 'K').length
    ) {
      const peter = game.roles?.[color] === 'peter' ? secretSquare(game, color) : -1;
      let q =
        peter >= 0
          ? peter
          : pick(
              piecesOf(game, color).filter((i) => game.board[i].id !== game.secrets?.[1 - color]),
            );
      if (peter >= 0) {
        game.secrets[color] = null;
        game.board[q].color = color;
        record(game, 'Пётр I раскрылся на ' + squareName(q), 'event');
      }
      if (q === undefined) continue;
      game.board[q].kind = 'K';
      game.doubles[color] = false;
      list.push(squareName(q));
      record(game, side[color] + ': двойник на ' + squareName(q), 'event');
    }
  return list.length ? 'Это был двойник!' : '';
}

// После вызова и разоблачения мир замирает до решения соперника.
function answer(g, a) {
  const caller = g.challenge;
  if (!['accept', 'decline'].includes(a.ability)) throw new RangeError('Ответьте на вызов');
  delete g.challenge;
  if (a.ability === 'accept') {
    startDuel(g);
    g.color = g.duelFirst = caller;
    record(g, 'Вызов принят. Первым ходит Пушкин.', 'event');
  } else {
    if (g.doubles[g.color]) {
      g.doubles[g.color] = false;
      record(g, 'Отказ. Двойник покинул доску.', 'event');
    } else {
      g.extra[caller]++;
      record(g, 'Отказ. Пушкин получает +1 жизнь в финале.', 'event');
    }
  }
  return [];
}
function unmask(g, c, to, victim) {
  // Под чужим цветом всё это время стоял король атакующего.
  const other = king(g, c);
  if (g.board[to]?.color !== c || other === undefined) {
    conclude(g, c, 'Масочник остался без ответного взятия.', true);
    return;
  }
  // На открывшейся стороне король Масочника возвращает свой цвет.
  if (other !== to) g.board[other].color = 1 - c;
  else if (Number.isInteger(g.last[0])) {
    g.board[g.last[0]] = g.board[to];
    g.board[g.last[0]].color = 1 - c;
  }
  g.board[to] = victim;
  victim.color = c;
  const reply = piecesOf(g, 1 - c)
    .filter((i) => moves(g, i).includes(to))
    .map((from) => ({ from, to }));
  if (!reply.length) {
    conclude(g, c, 'Маска сорвана. Клетку ' + squareName(to) + ' никто не защищал.', true);
    return;
  }
  g.reply = reply;
  g.saved = 'Подмена! Забери короля на ' + squareName(to);
  record(g, g.saved, 'event');
}
function applyAction(game, a) {
  if (game.win !== null || game.bout) throw new Error('Ходы недоступны');
  if (game.khan) return flee(game, a);
  if (game.challenge !== undefined) return answer(game, a);
  const { ability, from, to } = a,
    color = game.color,
    enemy = 1 - color;
  game.saved = '';
  game.bonus = '';
  if (game.reply) {
    if (ability || !game.reply.some((x) => x.from === from && x.to === to))
      throw new RangeError('Нужно ответное взятие');
    delete game.reply;
    const hits = execute(game, a);
    game.last = [from, to];
    conclude(game, color, 'Масочник вернул мат на ' + squareName(to) + '!', true);
    return hits;
  }
  if (ability === 'khan') {
    if (!offerings(game).includes(to)) throw new RangeError('Недоступная жертва');
    const counter = intercept(game, ability);
    if (counter) return counter;
    beginKhan(game, to);
    return [to];
  }
  const roleAction = !!labels[ability];
  if (roleAction && !classActions(game).some((x) => x.ability === ability && x.to === to))
    throw new RangeError('Приём недоступен');
  if (ability === 'horse' || ability === 'eight') {
    const counter = intercept(game, ability);
    if (counter) return counter;
  }
  const victim = game.board[to],
    mover = game.board[from];
  const direct = (!ability || ability === 'rock') && victim?.kind === 'K' && victim.color === enemy;
  let hits;
  if (roleAction) hits = useClass(game, a);
  else {
    let desc =
      ability === 'pass'
        ? 'Пропуск хода'
        : ability === 'shot'
          ? 'Огненный шар! −1 ♥'
          : ability
            ? weapons[ability][0] + ' · ' + squareName(to)
            : names[mover.kind] +
              ' ' +
              squareName(from) +
              (victim ? ' × ' : ' → ') +
              squareName(to);
    record(game, desc, color ? 'black' : 'white');
    game.last = [from, to].filter(Number.isInteger);
    hits = execute(game, a);
  }
  if (ability && !roleAction && ability !== 'shot' && ability !== 'pass') {
    game.cooldown[color] = 2;
    do {
      game.items[color] = drawAbility(game);
    } while (game.items[color] === ability);
  } else if (game.cooldown[color]) game.cooldown[color]--;
  game.color = enemy;
  if (game.win !== null || game.challenge !== undefined) return hits;
  if (game.roles && !game.duel) {
    if (resolveSecretLoss(game)) return hits;
    if (!ability && game.roles[enemy] === 'trojan' && mover.id === game.secrets[enemy]) {
      game.trail = { color, from, to };
      record(game, 'След шпиона! Он ушёл с ' + squareName(from) + '.', 'event');
    }
    const dead = [0, 1].filter((c) => king(game, c) === undefined);
    if (dead.length === 2) {
      conclude(game, 2, 'Оба короля погибли за один ход. Ничья.');
      return hits;
    }
    if (direct && game.roles[enemy] === 'mask') {
      unmask(game, color, to, victim);
      return hits;
    }
    if (dead.includes(enemy) && game.roles[color] === 'mask') {
      conclude(game, enemy, 'Масочник первым уничтожил своего настоящего короля.', true);
      return hits;
    }
    if (direct && game.roles[color] === 'eight' && game.used[color] && mover.kind === 'N') {
      conclude(game, color, 'Конница захватила короля!');
      return hits;
    }
    if (
      !ability &&
      game.roles[color] === 'peter' &&
      mover.id === game.secrets[color] &&
      Math.floor(to / 8) === (color ? 7 : 0)
    ) {
      conclude(game, color, 'Пётр I добрался до последнего ряда!');
      return hits;
    }
  }
  if (game.duel) {
    if (checkWinner(game)) return hits;
    if (ability === 'shot') {
      let q = pick(free(game).filter((q) => ring(q) >= game.edge));
      if (q !== undefined) {
        game.board[q] = game.board[to];
        game.board[to] = null;
      }
    }
    if (color !== game.duelFirst) {
      if (game.round % 2 === 0 && game.edge < 3) shrinkArena(game);
      game.round++;
    }
  } else {
    game.saved = restoreKings(game);
    if (!piecesOf(game, 0, 'K').length || !piecesOf(game, 1, 'K').length) startDuel(game);
  }
  checkFaceoff(game, a);
  return hits;
}
function endRound(game) {
  if (
    game.win !== null ||
    game.reply ||
    game.challenge !== undefined ||
    game.duel ||
    game.khan ||
    game.bout
  )
    return [];
  if (game.round === 9) {
    startDuel(game);
    return [];
  }
  let type = game.event.type,
    hit = resolveEvent(game);
  record(game, events[type][0], 'event');
  if (resolveSecretLoss(game, true)) return hit;
  if (game.roles && [0, 1].every((c) => king(game, c) === undefined)) {
    conclude(game, 2, 'Событие уничтожило обоих королей. Ничья.');
    return hit;
  }
  game.saved = restoreKings(game);
  game.bonus = '';
  if (game.round % 3 === 0 && piecesOf(game, 0, 'K').length && piecesOf(game, 1, 'K').length) {
    let bonus = pick(
        [
          'swap',
          'rain',
          'blender',
          'civil',
          'zoo',
          'clone',
          'party',
          'evac',
          'army',
          'quake',
        ].filter((x) => x !== type),
      ),
      rule = game.rule;
    game.event = { type: bonus, squares: [], direction: 0, arg: '' };
    resolveEvent(game);
    game.rule = rule;
    if (resolveSecretLoss(game, true)) return hit;
    game.bonus = events[bonus][0];
    record(game, 'Сюрприз! ' + game.bonus, 'event');
  }
  game.last = [];
  if (!piecesOf(game, 0, 'K').length || !piecesOf(game, 1, 'K').length) startDuel(game);
  else {
    game.round++;
    forecast(game);
  }
  return hit;
}

export { newGame, applyAction, endRound };
