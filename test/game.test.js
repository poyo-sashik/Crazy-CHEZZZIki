import { tickBout } from '../src/game/sparring.js';
import { settleBout } from '../src/game/tyson.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyAction, endRound } from '../src/game/match.js';
import { piecesOf, put, ring, squareName } from '../src/game/board.js';
import { actions, moves, execute } from '../src/game/moves.js';
import { canShoot, startDuel, shrinkArena } from '../src/game/duel.js';
import { targets, weapons, damageZone } from '../src/game/abilities.js';
import { events, forecast, resolveEvent } from '../src/game/events.js';
import { chooseAction } from '../src/game/bot.js';

test('Обе расстановки и координаты доски', () => {
  assert.equal(squareName(0), 'a8');
  assert.equal(squareName(63), 'h1');
  for (const [setup, count] of [
    ['classic', 16],
    ['pawns', 12],
  ]) {
    const game = newGame(setup);
    for (const color of [0, 1]) {
      assert.equal(piecesOf(game, color).length, count);
      assert.equal(piecesOf(game, color, 'K').length, 1);
    }
    assert.notEqual(game.items[0], game.items[1]);
  }
});

test('Пешка бьёт назад, не прыгает через фигуру и превращается в ферзя', () => {
  const game = newGame();
  game.board.fill(null);
  put(game, 36, 0, 'P');
  put(game, 43, 1, 'R');
  put(game, 28, 0, 'B');
  assert.deepEqual(moves(game, 36), [43]);
  put(game, 8, 0, 'P');
  execute(game, { from: 8, to: 0 });
  assert.equal(game.board[0].kind, 'Q');
});

test('У каждого игрока есть одно право на замену короля', () => {
  const game = newGame('classic');
  game.items[0] = 'bomb';
  applyAction(game, { ability: 'bomb', to: 4 });
  assert.deepEqual(game.doubles, [true, false]);
  assert.equal(piecesOf(game, 1, 'K').length, 1);
  assert.equal(game.duel, false);
  const king = piecesOf(game, 1, 'K')[0];
  game.event = { type: 'ufo', squares: [king] };
  endRound(game);
  assert.equal(game.duel, true);
  assert.deepEqual(game.hp, [3, 2]);
});

test('Способность расходует ход и восстанавливается после двух ходов игрока', () => {
  const game = newGame('classic');
  game.items[0] = 'rise';
  applyAction(game, { ability: 'rise', to: 32 });
  assert.equal(game.color, 1);
  assert.equal(game.board[32].kind, 'Q');
  assert.notEqual(game.items[0], 'rise');
  for (let turn = 0; turn < 2; turn++) {
    applyAction(game, { from: 8 + turn, to: 16 + turn });
    game.event = { type: 'warp', squares: [] };
    endRound(game);
    assert.deepEqual(targets(game, game.items[0]), []);
    applyAction(game, { from: 48 + turn, to: 40 + turn });
    assert.equal(game.cooldown[0], 1 - turn);
  }
});

test('Нельзя подкупить короля, а луч щадит короля на краю', () => {
  const game = newGame('classic');
  assert(!targets(game, 'flip').includes(4));
  assert(!damageZone(game, 'laser', 4).includes(4));
  assert(damageZone(game, 'laser', 4).includes(12));
});

test('Для каждой способности есть допустимое действие', () => {
  assert.equal(Object.keys(weapons).length, 8);
  for (const ability of Object.keys(weapons)) {
    const game = newGame('classic');
    game.items[0] = ability;
    const action = actions(game).find((a) => a.ability === ability);
    assert.ok(action, ability);
    applyAction(game, action);
    assert.equal(game.cooldown[0], 2);
  }
});

test('Все события сохраняют размер доски и уникальность фигур', () => {
  assert.equal(Object.keys(events).length, 20);
  for (const type of Object.keys(events)) {
    const game = newGame('classic');
    game.events = [type];
    forecast(game);
    assert.equal(game.event.type, type);
    assert.ok(game.event.squares.every((i) => i >= 0 && i < 64));
    resolveEvent(game);
    assert.equal(game.board.length, 64);
    const ids = game.board.filter(Boolean).map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, type);
  }
});

test('Бонусное событие не отменяет временное правило', () => {
  const game = newGame();
  game.round = 3;
  game.event = { type: 'chicken', squares: [] };
  endRound(game);
  assert.ok(game.bonus);
  assert.equal(game.rule, 'chicken');
});

test('Девятый раунд запускает дуэль. Последний выстрел завершает игру', () => {
  const game = newGame('classic');
  game.round = 9;
  endRound(game);
  assert.equal(game.duel, true);
  assert.equal(canShoot(game), false);
  applyAction(game, { from: 60, to: 59 });
  assert.equal(canShoot(game), true);
  game.hp[0] = 1;
  applyAction(
    game,
    actions(game).find((a) => a.ability === 'shot'),
  );
  assert.equal(game.win, 1);
  assert.deepEqual(actions(game), []);
});

test('Если оба короля погибли от огня, объявляется ничья', () => {
  const game = newGame('classic');
  startDuel(game);
  game.hp = [1, 1];
  shrinkArena(game);
  assert.equal(game.win, 2);
});

test('Бот выбирает легальный ход без изменений на исходной доске', () => {
  const game = newGame();
  const snapshot = structuredClone(game);
  const choice = chooseAction(game);
  assert.deepEqual(game, snapshot);
  assert.ok(actions(game).some((action) => JSON.stringify(action) === JSON.stringify(choice)));
});

test('Сто партий с воспроизводимым генератором доходят до финала', (t) => {
  let seed = 20261224;
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  for (let i = 0; i < 100; i++) {
    const game = newGame(i % 2 ? 'classic' : 'pawns');
    game.vsBot = true;
    for (let ply = 0; ply < 45 && game.win === null; ply++) {
      const side = game.color;
      applyAction(game, chooseAction(game));
      if (game.bout) {
        while (game.bout.winner === null)
          tickBout(game.bout, [{ move: 1, attack: 'jab' }, { move: -1 }]);
        settleBout(game);
      } else if (side === 1 && !game.duel) endRound(game);
      for (const color of [0, 1]) {
        const kings = piecesOf(game, color, 'K');
        assert.equal(kings.length, 1);
        if (game.duel) assert.ok(ring(kings[0]) >= game.edge);
      }
    }
    assert.ok([0, 1, 2].includes(game.win), 'Партия ' + i);
  }
});
