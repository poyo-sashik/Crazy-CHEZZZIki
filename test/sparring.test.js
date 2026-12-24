import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyAction, endRound } from '../src/game/match.js';
import { actions } from '../src/game/moves.js';
import { openingMove, settleBout } from '../src/game/tyson.js';
import { chooseAction } from '../src/game/bot.js';
import { createBout, tickBout, cpuInput, duration } from '../src/game/sparring.js';

function opening(setup = 'pawns') {
  const game = newGame(setup);
  applyAction(game, openingMove(game));
  applyAction(game, chooseAction(game));
  return game;
}
function advance(b, n, a = {}, z = {}) {
  for (let i = 0; i < n; i++) tickBout(b, [a, z]);
}
function closeFight() {
  const b = createBout([36, 28]);
  b.players[0].x = 260;
  b.players[1].x = 365;
  return b;
}

test('В обеих расстановках бот отвечает e5. До конца боя события и ходы остановлены', () => {
  for (const setup of ['classic', 'pawns']) {
    const g = opening(setup);
    assert.deepEqual(g.bout.squares, [36, 28]);
    assert.deepEqual(actions(g), []);
    const copy = structuredClone(g);
    endRound(g);
    assert.deepEqual(g, copy);
    assert.throws(() => settleBout(g));
  }
});
test('Вызов работает на других вертикалях только первым ходом пешек вплотную', () => {
  for (const [to, expected] of [
    [27, true],
    [28, false],
    [19, false],
  ]) {
    const g = newGame('classic');
    applyAction(g, { from: 51, to: 35 });
    applyAction(g, { from: to === 28 ? 12 : 11, to });
    assert.equal(!!g.bout, expected);
  }
  const g = newGame('classic');
  g.round = 2;
  applyAction(g, { from: 51, to: 35 });
  applyAction(g, { from: 11, to: 27 });
  assert.equal(g.bout, undefined);
  const other = newGame('classic');
  other.items[0] = 'rock';
  applyAction(other, { ability: 'rock', from: 52, to: 36 });
  applyAction(other, { from: 12, to: 28 });
  assert.equal(other.bout, undefined);
});
test('Вне дистанции удара нет. Кик длиннее джеба, но дороже', () => {
  for (const attack of ['jab', 'kick']) {
    const b = closeFight();
    b.players[1].x = 430;
    advance(b, 15, { attack });
    assert.equal(b.players[1].hp, attack === 'jab' ? 100 : 81);
    assert.equal(b.players[0].energy, attack === 'jab' ? 88 : 76);
  }
});
test('Блок останавливает удары, но не бросок. Запас сил восстанавливается', () => {
  for (const attack of ['jab', 'kick', 'throw']) {
    const b = closeFight();
    advance(b, 17, { attack }, { guard: true });
    assert.equal(b.players[1].hp, attack === 'throw' ? 75 : 100);
    assert.equal(b.players[1].thrown, attack === 'throw');
    advance(b, 125);
    assert.equal(b.players[0].energy, 100);
    assert.equal(b.players[1].thrown, false);
  }
});
test('Двойной нокаут рассчитывается одновременно. Итог необратим', () => {
  const b = closeFight();
  for (const p of b.players) p.hp = 10;
  advance(b, 6, { attack: 'jab' }, { attack: 'jab' });
  assert.equal(b.winner, 2);
  assert.deepEqual(
    b.players.map((p) => p.hp),
    [0, 0],
  );
  advance(b, 60);
  assert.equal(b.tick, 6);
});
test('Бой заканчивается по времени. При ничьей обе пешки остаются', () => {
  const g = opening();
  advance(g.bout, duration - 1);
  assert.equal(g.bout.winner, null);
  advance(g.bout, 1);
  assert.equal(g.bout.winner, 2);
  const before = structuredClone(g.board);
  settleBout(g);
  assert.deepEqual(g.board, before);
  assert.equal(g.round, 2);
  assert.equal(g.color, 0);
});
test('После боя на доске меняются ровно две клетки, следующий ход у белых', () => {
  for (const winner of [0, 1]) {
    const g = opening(),
      before = structuredClone(g.board);
    g.bout.players[1 - winner].hp = 90;
    advance(g.bout, duration);
    const squares = g.bout.squares;
    settleBout(g);
    assert.equal(g.board[squares[winner]].kind, 'Q');
    assert.equal(g.board[squares[1 - winner]], null);
    for (const [i, p] of before.entries())
      if (!squares.includes(i)) assert.deepEqual(g.board[i], p);
    assert.equal(g.color, 0);
    assert.equal(g.round, 2);
    assert.ok(actions(g).length);
    assert.throws(() => settleBout(g));
  }
});
test('Бот сокращает дистанцию и может отправить неподвижного соперника в нокаут', () => {
  const b = createBout([36, 28]);
  while (b.winner === null) tickBout(b, [{}, cpuInput(b, 1, () => 0.83)]);
  assert.equal(b.winner, 1);
  assert.equal(b.players[0].hp, 0);
  assert.ok(b.players[0].x >= 62 && b.players[1].x - b.players[0].x >= 100);
});
