import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, applyAction, endRound } from '../src/game/match.js';
import { classes, startingClasses, secretSquare, king, suspects } from '../src/game/classes.js';
import { actions, moves } from '../src/game/moves.js';
import { piecesOf, put } from '../src/game/board.js';
import { chooseAction } from '../src/game/bot.js';
import { openingMove, settleBout } from '../src/game/tyson.js';
import { tickBout } from '../src/game/sparring.js';
import { startDuel, shrinkArena } from '../src/game/duel.js';
const keys = Object.keys(classes);
const game = (a, b) => newGame('classic', [a, b]);
const use = (g, k) => {
  const a = actions(g).find((a) => a.ability === k);
  assert.ok(a, k);
  applyAction(g, a);
};
function empty(a, b) {
  const g = game(a, b);
  g.board.fill(null);
  put(g, 60, 0, 'K');
  put(g, 4, 1, 'K');
  return g;
}
test('Оба дебюта доступны любому стартовому классу. До жертвы класс не меняется', () => {
  assert.equal(startingClasses.length, 8);
  assert.ok(startingClasses.includes('khan'));
  for (const setup of ['classic', 'pawns'])
    for (const k of startingClasses) {
      const g = newGame(setup, [k, k]);
      for (const color of [0, 1]) {
        const temp = structuredClone(g);
        temp.color = color;
        const sacrifice = actions(temp).find((a) => a.ability === 'khan');
        assert.ok(sacrifice);
        assert.equal(temp.roles[color], k);
        assert.throws(
          () => applyAction(temp, { ability: 'khan', to: king(temp, color) }),
          RangeError,
        );
        assert.equal(temp.roles[color], k);
        applyAction(temp, sacrifice);
        assert.equal(temp.roles[color], 'khan');
        if (k === 'trojan') assert.equal(temp.win, 1 - color);
        else if (k === 'eight') assert.equal(temp.win, color);
        else assert.equal(temp.khan.caller, color);
      }
      applyAction(g, openingMove(g));
      applyAction(g, chooseAction(g));
      assert.ok(g.bout);
    }
});
test('Конница, дуэль и танк — немедленные исходы при обоих цветах', () => {
  for (const [a, b, won] of [
    ['khan', 'trojan', false],
    ['eight', 'trojan', false],
    ['eight', 'khan', false],
    ['khan', 'eight', true],
    ['eight', 'peter', true],
    ['pushkin', 'general', false],
    ['pushkin', 'napoleon', true],
    ['napoleon', 'general', true],
  ])
    for (const c of [0, 1]) {
      const g = game(c ? b : a, c ? a : b);
      g.color = c;
      if (a === 'napoleon') put(g, c ? 32 : 24, c, 'P');
      use(g, a);
      assert.equal(g.win, won ? c : 1 - c);
      assert.deepEqual(actions(g), []);
      if (b === 'trojan') {
        assert.equal(piecesOf(g, c, 'N').length, 0);
        assert.equal(king(g, 1 - c), secretSquare(g, 1 - c));
      }
      const saved = structuredClone(g);
      endRound(g);
      assert.deepEqual(g, saved);
    }
});
test('Шпион скрыт у соперника. Правильная проверка убивает, промах стоит фигуры', () => {
  for (const setup of ['pawns', 'classic']) {
    const g = newGame(setup, ['general', 'trojan']);
    const q = secretSquare(g, 1);
    assert.ok(suspects(g, 0).includes(q));
    assert.equal(g.board[q].color, 0);
    assert.equal(g.log.length, 0);
    const miss = structuredClone(g),
      bad = suspects(g, 0).find((i) => i !== q);
    applyAction(miss, { ability: 'inspect', to: bad });
    assert.equal(miss.win, null);
    assert.equal(miss.board[bad], null);
    miss.color = 0;
    assert.ok(!actions(miss).some((a) => a.ability === 'inspect'));
    applyAction(g, { ability: 'inspect', to: q });
    assert.equal(g.win, 0);
  }
  const g = game('general', 'trojan');
  g.items[0] = 'horse';
  use(g, 'horse');
  assert.equal(g.win, 1);
});
test('Приём Пушкина замораживает доску, отказ и принятие работают за оба цвета', () => {
  for (const c of [0, 1]) {
    const g = game('pushkin', 'pushkin');
    g.color = c;
    use(g, 'pushkin');
    assert.deepEqual(
      actions(g).map((a) => a.ability),
      ['accept', 'decline'],
    );
    const copy = structuredClone(g);
    endRound(g);
    assert.deepEqual(g, copy);
    use(g, 'decline');
    assert.equal(g.color, 1 - c);
    assert.equal(g.doubles[1 - c], false);
    assert.equal(g.extra[c], 1);
    g.color = c;
    assert.ok(!actions(g).some((a) => a.ability === 'pushkin'));
    use(copy, 'accept');
    assert.ok(copy.duel);
    assert.equal(copy.color, c);
  }
});
test('После призыва конь берёт короля без двойника. Танк требует открытой линии', () => {
  const g = game('eight', 'general');
  use(g, 'eight');
  assert.equal(piecesOf(g, 0, 'N').length, 10);
  g.color = 0;
  put(g, 19, 0, 'N');
  applyAction(g, { from: 19, to: 4 });
  assert.equal(g.win, 0);
  const x = empty('general', 'general');
  assert.ok(!actions(x).some((a) => a.ability === 'general'));
  x.round = 3;
  put(x, 28, 1, 'P');
  assert.ok(!actions(x).some((a) => a.ability === 'general'));
  x.board[28] = null;
  use(x, 'general');
  assert.equal(x.win, 0);
});
test('Настоящий Пётр может стать королём, дойти до края или погибнуть', () => {
  const g = game('peter', 'general'),
    i = secretSquare(g, 0);
  const x = structuredClone(g);
  x.color = 1;
  x.items[1] = 'rock';
  applyAction(x, { ability: 'rock', from: 0, to: 60 });
  assert.equal(king(x, 0), i);
  const y = structuredClone(g);
  applyAction(y, { ability: 'inspect', to: i });
  assert.equal(y.win, 1);
  g.board[8] = g.board[i];
  g.board[i] = null;
  g.board[0] = null;
  applyAction(g, { from: 8, to: 0 });
  assert.equal(g.win, 0);
});
test('У Масочника ровно один ответ. Без прикрытия он проигрывает', () => {
  for (const defended of [false, true]) {
    const g = empty('general', 'mask');
    put(g, 12, 0, 'R');
    if (defended) put(g, 3, 1, 'Q');
    applyAction(g, { from: 12, to: 4 });
    if (!defended) {
      assert.equal(g.win, 0);
      continue;
    }
    assert.equal(g.win, null);
    assert.equal(g.board[4].color, 0);
    assert.deepEqual(actions(g), [{ from: 3, to: 4 }]);
    endRound(g);
    assert.equal(g.round, 1);
    applyAction(g, chooseAction(g));
    assert.equal(g.win, 1);
  }
});
test('Масочник забирает ничью, но проигрывает за обычную победу', () => {
  const g = game('mask', 'general');
  startDuel(g);
  g.hp = [1, 1];
  shrinkArena(g);
  assert.equal(g.win, 0);
  const x = empty('mask', 'general');
  put(x, 12, 0, 'Q');
  applyAction(x, { from: 12, to: 4 });
  assert.equal(x.win, 1);
  const d = game('mask', 'general');
  startDuel(d);
  d.hp = [2, 1];
  shrinkArena(d);
  assert.equal(d.win, 1);
});
test('Боты доигрывают все 64 пары в каждой из двух расстановок', (t) => {
  let seed = 34109;
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  for (const setup of ['pawns', 'classic'])
    for (const a of keys)
      for (const b of keys) {
        const g = newGame(setup, [a, b]);
        for (let i = 0; i < 60 && g.win === null; i++) {
          const c = g.color;
          const action = chooseAction(g);
          assert.ok(
            actions(g).some((x) => JSON.stringify(x) === JSON.stringify(action)),
            [a, b, i, JSON.stringify(action)].join(' '),
          );
          applyAction(g, action);
          if (g.bout) {
            while (g.bout.winner === null)
              tickBout(g.bout, [{ move: 1, attack: 'jab' }, { move: -1 }]);
            settleBout(g);
          } else if (action.ability === 'decline' ? g.color === 0 : c === 1) endRound(g);
          const ids = g.board.filter(Boolean).map((p) => p.id);
          assert.equal(new Set(ids).size, ids.length);
        }
        assert.ok([0, 1, 2].includes(g.win), [a, b, setup].join(' '));
      }
});
test('Вплотную к королю Масочник может устроить взаимное уничтожение', () => {
  const g = empty('mask', 'general');
  g.board[4] = null;
  put(g, 59, 1, 'K');
  use(g, 'mask');
  assert.equal(g.win, 0);
  assert.ok(g.board.every((p) => !p));
});
test('Тайный царь чёрных доходит до первой горизонтали', () => {
  const g = game('general', 'peter'),
    i = secretSquare(g, 1);
  g.color = 1;
  g.board[48] = g.board[i];
  g.board[i] = null;
  g.board[56] = null;
  applyAction(g, { from: 48, to: 56 });
  assert.equal(g.win, 1);
});
test('Хроника оставляет след после движения шпиона, проверка идёт по новой клетке', () => {
  const g = game('general', 'trojan');
  const from = secretSquare(g, 1);
  const a = actions(g).find((a) => a.from === from && !a.ability);
  applyAction(g, a);
  assert.equal(g.trail.from, from);
  assert.equal(secretSquare(g, 1), a.to);
  g.color = 0;
  applyAction(g, chooseAction(g));
  assert.equal(g.win, 0);
});
test('Пётр получает жизнь за тайну, а большой пожар сжигает двойника', () => {
  const g = game('peter', 'general');
  startDuel(g);
  assert.deepEqual(g.hp, [3, 2]);
  const x = game('napoleon', 'peter');
  assert.equal(x.doubles[1], true);
  put(x, 26, 0, 'N');
  use(x, 'napoleon');
  assert.equal(x.doubles[1], false);
  x.event = { type: 'ufo', squares: [king(x, 1)] };
  endRound(x);
  assert.equal(x.duel, true);
  assert.equal(x.hp[1], 2);
  assert.equal(x.win, null);
});
test('В дуэли по вызову чёрных раунд кончается после хода белых', () => {
  const g = game('eight', 'pushkin');
  g.color = 1;
  use(g, 'pushkin');
  use(g, 'accept');
  applyAction(g, { from: 3, to: 11 });
  assert.equal(g.round, 1);
  applyAction(g, { from: 60, to: 52 });
  assert.equal(g.round, 2);
  assert.equal(g.color, 1);
});
test('Конные классы прыгают через строй обоими цветами. Погоня оставляет только шаги короля', () => {
  for (const k of ['khan', 'trojan', 'eight'])
    for (const c of [0, 1]) {
      const g = newGame('classic', c ? ['general', k] : [k, 'general']);
      g.color = c;
      const i = piecesOf(g, c, 'N')[0];
      assert.deepEqual(
        moves(g, i),
        g.board.flatMap((p, j) => (p?.color !== c ? [j] : [])),
      );
      assert.equal(moves(g, i).length, 48);
      assert.ok(actions(g).some((a) => a.from === i && a.to === king(g, 1 - c)));
      g.color = 1 - c;
      assert.equal(moves(g, piecesOf(g, 1 - c, 'N')[0]).length, 2);
      g.color = c;
      applyAction(
        g,
        actions(g).find((a) => a.ability === 'khan' && a.to !== i),
      );
      assert.deepEqual(moves(g, piecesOf(g, 1 - c, 'N')[0]), []);
    }
});
test('Двойники только у Петра и Троянского коня во всех сочетаниях классов', () => {
  for (const setup of ['classic', 'pawns'])
    for (const a of keys)
      for (const b of keys) {
        const g = newGame(setup, [a, b]);
        assert.deepEqual(
          g.doubles,
          [a, b].map((k) => k === 'peter' || k === 'trojan'),
        );
      }
});
test('Взятие двойника раскрывает именно тайную фигуру и спасает лишь раз', () => {
  for (const setup of ['classic', 'pawns'])
    for (const role of ['peter', 'trojan', 'khan', 'general', 'pushkin', 'napoleon', 'eight'])
      for (const c of [0, 1]) {
        const g = newGame(setup, c ? ['general', role] : [role, 'general']);
        const q = secretSquare(g, c),
          id = g.secrets[c];
        g.color = 1 - c;
        g.items[g.color] = 'rock';
        const from = piecesOf(g, g.color).find((i) => g.board[i].kind !== 'K' && i !== q);
        applyAction(g, { ability: 'rock', from, to: king(g, c) });
        assert.deepEqual(g.doubles, [false, false]);
        if (q < 0) {
          assert.equal(g.duel, true);
          continue;
        }
        assert.equal(g.duel, false);
        assert.equal(king(g, c), q);
        assert.equal(g.board[q].id, id);
        assert.equal(g.secrets[c], null);
        assert.match(g.saved, /двойник/);
        if (role === 'trojan') {
          const x = structuredClone(g);
          x.color = 1 - c;
          x.cooldown[x.color] = 0;
          x.items[x.color] = 'horse';
          applyAction(x, { ability: 'horse', to: 30 });
          assert.equal(x.win, null);
        }
        g.event = { type: 'ufo', squares: [q] };
        endRound(g);
        assert.equal(g.duel, true);
      }
});
test('При отказе Пушкину теряется защита и нельзя повторно спастись тайной фигурой', () => {
  for (const k of ['trojan', 'peter']) {
    const g = game('pushkin', k);
    use(g, 'pushkin');
    use(g, 'decline');
    assert.deepEqual(g.extra, [0, 0]);
    assert.equal(g.doubles[1], false);
    g.event = { type: 'ufo', squares: [4] };
    endRound(g);
    assert.equal(g.duel, true);
    assert.equal(g.hp[1], 2);
  }
});
