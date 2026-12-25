import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wallet, roulette, slots, levels, survives, prices } from '../src/game/economy.js';
import { startingClasses } from '../src/game/classes.js';
test('Классы и кошелёк сохраняются. Нельзя списать дважды или уйти в минус', () => {
  let data;
  const storage = { getItem: () => data, setItem: (key, v) => (data = v) };
  let w = wallet(storage);
  assert.deepEqual(Object.keys(prices).sort(), [...startingClasses].sort());
  assert.equal(w.coins, 60);
  assert.equal(w.buy('mask'), false);
  assert.ok(w.buy('eight'));
  w = wallet(storage);
  assert.ok(w.owns('eight'));
  assert.equal(w.buy('eight'), false);
  assert.equal(w.stake(10), null);
  for (let i = 0; i < 2; i++) assert.equal(w.reward({ vsBot: true, win: 1 }), 5);
  const pay = w.stake(10);
  assert.equal(w.coins, 0);
  assert.ok(pay(2));
  assert.equal(pay(2), false);
  assert.equal(w.coins, 20);
  assert.equal(w.stake(-10), null);
});
test('Одна награда на финал и все классы за 12 побед', () => {
  const w = wallet();
  for (let i = 0; i < 12; i++) {
    const g = { vsBot: true, win: null };
    assert.equal(w.reward(g), 0);
    g.win = 0;
    w.reward(g);
    w.reward(g);
    assert.equal(w.coins, 60 + (i + 1) * 30);
  }
  for (const k of startingClasses) if (!w.owns(k)) assert.ok(w.buy(k));
  assert.equal(w.coins, 0);
  assert.equal(w.reward({ win: 1, vsBot: false }), 10);
  assert.equal(w.reward({ win: 0, vsBot: true, chosenBot: true }), 10);
  assert.equal(w.reward({ win: 2, vsBot: true }), 5);
});
test('Возврат по всем секторам, 64 комбинациям и ступеням ракетки', () => {
  for (const color of ['green', 'red', 'black']) {
    let sum = 0;
    for (let n = 0; n < 19; n++) sum += roulette(n, color);
    assert.equal(sum, 18);
  }
  let total = 0;
  for (let i = 0; i < 64; i++) total += slots([i % 4, (i >> 2) % 4, i >> 4]);
  assert.equal(total, 60);
  for (const x of levels) {
    assert.ok(survives(0.95 / x - 0.00001, x));
    assert.ok(!survives(0.95 / x, x));
  }
});
