import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame as createGame, applyAction, endRound } from '../src/game/match.js';
import { actions, moves } from '../src/game/moves.js';
import { targets } from '../src/game/abilities.js';
import { all, piecesOf, put } from '../src/game/board.js';
import { chooseAction } from '../src/game/bot.js';
import { firstWave, arrivalTimes, incoming, offerings } from '../src/game/khan.js';

const newGame = (setup) => createGame(setup, ['khan', 'khan']);
function start(to = 40, game = newGame()) {
  applyAction(game, { ability: 'khan', to });
  return game;
}
function step(g, to) {
  const from = piecesOf(g, g.color, 'K')[0];
  return applyAction(g, { from, to: to ?? from });
}
function finish(g, winner) {
  assert.equal(g.win, winner);
  assert.equal(piecesOf(g, winner, 'N').length, 64);
  assert.equal(new Set(g.board.map((p) => p.id)).size, 64);
  assert.deepEqual(actions(g), []);
  assert.deepEqual(incoming(g), []);
}

test('Волна из каждого из 64 полей достигает всей доски не позднее шестого прыжка', () => {
  assert.deepEqual(firstWave(0), [10, 17]);
  for (const origin of all) {
    const t = arrivalTimes(origin);
    assert.deepEqual(
      all.filter((i) => t[i] === 0),
      [origin],
    );
    assert.ok(Math.max(...t) <= 6);
    for (const i of all)
      if (i !== origin) assert.equal(t[i], 1 + Math.min(...firstWave(i).map((j) => t[j])));
  }
});
test('Вызов только в раундах 1–3, без чужих фигур, пустых клеток и короля', () => {
  const g = newGame();
  for (const i of [60, 0, 1]) assert.throws(() => start(i, g), RangeError);
  g.round = 3;
  assert.equal(offerings(g).length, 11);
  g.round = 4;
  assert.throws(() => start(40, g), RangeError);
  g.round = 1;
  g.duel = true;
  assert.deepEqual(offerings(g), []);
});
test('Чёрные вызывают табун. Белые ходят первыми, старые события больше не срабатывают', () => {
  const g = newGame('classic');
  g.color = 1;
  g.rule = 'warp';
  start(8, g);
  const old = structuredClone(g);
  endRound(g);
  assert.deepEqual(g, old);
  assert.equal(g.color, 0);
  assert.deepEqual(targets(g, 'bomb'), []);
  assert.deepEqual(moves(g, 59), []);
  assert.deepEqual(offerings(g), []);
  assert.equal(g.rule, '');
  assert.deepEqual(step(g, 59), []);
  assert.equal(g.board[59].kind, 'K');
  const next = incoming(g);
  assert.deepEqual(step(g), next);
  assert.equal(g.khan.wave, 2);
  assert.ok(next.every((i) => g.board[i].kind === 'N' && g.board[i].color === 1));
});
test('a3 — если оба стоят, на второй волне погибает белый король', () => {
  const g = start();
  for (let n = 0; n < 4; n++) step(g);
  assert.equal(g.khan.wave, 2);
  finish(g, 1);
});
test('a3 — побег через f2 и g3 меняет исход той же позиции', () => {
  const g = start();
  for (const i of [53, 46, 39, 47]) {
    step(g);
    step(g, i);
  }
  assert.equal(g.khan.wave, 4);
  finish(g, 0);
});
test('При одновременном попадании проигрывает инициатор любого цвета', () => {
  for (const caller of [1, 0]) {
    const g = newGame();
    g.board.fill(null);
    g.color = caller;
    put(g, 0, caller, 'P');
    put(g, 10, 0, 'K');
    put(g, 17, 1, 'K');
    start(0, g);
    step(g);
    step(g);
    assert.deepEqual(g.khan.caught, [0, 1]);
    finish(g, 1 - caller);
  }
});
test('Короли не могут съесть друг друга и войти в табун', () => {
  const g = newGame();
  g.board.fill(null);
  put(g, 0, 0, 'P');
  put(g, 1, 1, 'K');
  put(g, 2, 0, 'K');
  start(0, g);
  for (const i of [0, 2]) assert.throws(() => step(g, i), RangeError);
  assert.equal(g.color, 1);
});
test('Бот спасается при наличии выхода. Обе расстановки и все стартовые жертвы доходят до финала', () => {
  for (const setup of ['classic', 'pawns'])
    for (const color of [0, 1]) {
      const game = newGame(setup);
      game.color = color;
      for (const origin of offerings(game)) {
        const g = start(origin, structuredClone(game));
        for (let n = 0; n < 12 && g.win === null; n++) {
          const before = structuredClone(g);
          const a = chooseAction(g);
          assert.deepEqual(g, before);
          const safe = (m) => g.khan.times[m.to] > g.khan.wave;
          if (actions(g).some(safe)) assert.ok(safe(a));
          applyAction(g, a);
        }
        assert.ok([0, 1].includes(g.win));
        finish(g, g.win);
      }
    }
});
