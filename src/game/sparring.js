// Бой идёт с фиксированным шагом в 1/60 секунды. Одновременные попадания
// рассчитываются по одной позиции до нанесения урона.
export const techniques = {
  jab: { startup: 6, duration: 23, reach: 146, damage: 10, cost: 12, push: 5, stun: 9 },
  kick: { startup: 15, duration: 41, reach: 183, damage: 19, cost: 24, push: 10, stun: 15 },
  throw: { startup: 10, duration: 52, reach: 119, damage: 25, cost: 33, push: 9, stun: 26 },
};
export const duration = 30 * 60;
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

function fighter(x) {
  return {
    x,
    hp: 100,
    energy: 100,
    guard: false,
    attack: null,
    frame: 0,
    velocity: 0,
    stun: 0,
    step: 0,
    walking: false,
    thrown: false,
  };
}
export function createBout(squares) {
  return {
    squares,
    tick: 0,
    players: [fighter(200), fighter(440)],
    winner: null,
    impacts: [],
    ai: { next: 0, input: {} },
  };
}

function prepare(p, input, direction) {
  p.guard = false;
  p.walking = false;
  p.x += p.velocity;
  p.velocity *= 0.82;
  if (p.stun > 0) {
    p.stun--;
    if (!p.stun) p.thrown = false;
    return;
  }
  if (p.attack && p.frame >= techniques[p.attack].duration) p.attack = null;
  if (!p.attack) {
    const attack = input.attack;
    if (techniques[attack] && p.energy >= techniques[attack].cost) {
      p.attack = attack;
      p.frame = 0;
      p.energy -= techniques[attack].cost;
    } else {
      p.guard = !!input.guard;
      p.energy = Math.min(100, p.energy + (p.guard ? 0.23 : 0.56));
      if (input.move) {
        p.x += input.move * (p.guard ? 1.4 : 3.85);
        p.walking = true;
        p.step += 0.23;
      }
    }
  }
  if (p.attack) {
    p.frame++;
    if (p.frame <= techniques[p.attack].startup)
      p.x += direction * (p.attack === 'jab' ? 1.5 : 0.6);
  }
}

export function tickBout(bout, inputs) {
  if (bout.winner !== null) return;
  bout.tick++;
  const [left, right] = bout.players;
  prepare(left, inputs[0], 1);
  prepare(right, inputs[1], -1);
  left.x = clamp(left.x, 62, 478);
  right.x = clamp(right.x, 162, 578);
  if (right.x - left.x < 100) {
    left.x = clamp((left.x + right.x) / 2 - 50, 62, 478);
    right.x = left.x + 100;
  }
  const pending = [];
  for (const [i, p] of bout.players.entries()) {
    const t = techniques[p.attack];
    if (!t || p.frame !== t.startup || right.x - left.x > t.reach) continue;
    const victim = bout.players[1 - i];
    const block = victim.guard && p.attack !== 'throw';
    pending.push({ i, t, kind: p.attack, damage: block ? 0 : t.damage, block, victim });
  }
  bout.impacts = bout.impacts.filter((h) => bout.tick - h.time < 19);
  for (const { i, t, kind, damage, block, victim: v } of pending) {
    v.hp = Math.max(0, v.hp - damage);
    const dir = i === 0 ? 1 : -1;
    v.velocity = dir * t.push * (block ? 0.4 : 1);
    if (!block) {
      v.attack = null;
      v.stun = t.stun;
      v.thrown = kind === 'throw';
    }
    bout.impacts.push({ i, kind, damage, block, x: v.x - dir * 34, time: bout.tick });
  }
  if (!left.hp || !right.hp || bout.tick >= duration)
    bout.winner = left.hp === right.hp ? 2 : left.hp > right.hp ? 0 : 1;
}

export function cpuInput(bout, side = 1, random = Math.random) {
  const ai = bout.ai;
  if (bout.tick < ai.next) return ai.input;
  const p = bout.players[side],
    other = bout.players[1 - side],
    gap = Math.abs(other.x - p.x);
  const forward = side === 1 ? -1 : 1;
  ai.next = bout.tick + 9 + Math.floor(random() * 10);
  const roll = random();
  if (gap > 175) ai.input = { move: forward };
  else if (p.energy < 14 || roll < 0.15) ai.input = { move: -forward, guard: true };
  else if (other.attack && roll < 0.48) ai.input = { guard: true };
  else if (gap < 119 && (other.guard || roll > 0.78)) ai.input = { attack: 'throw' };
  else if (roll < 0.68) ai.input = { move: forward, attack: gap < 144 ? 'jab' : null };
  else ai.input = { attack: 'kick' };
  return ai.input;
}
