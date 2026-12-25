export const prices = {
  khan: 0,
  pushkin: 0,
  general: 0,
  eight: 60,
  napoleon: 60,
  peter: 90,
  trojan: 90,
  mask: 120,
};
export const bets = [10, 20, 50];
export const levels = [1.2, 1.5, 2, 3, 5, 10];
export const storageKey = 'crazy-chezz.wallet.v1';
export function wallet(storage) {
  let state = { coins: 60, owned: [] },
    saved = false;
  try {
    const raw = JSON.parse(storage.getItem(storageKey));
    if (raw && Number.isSafeInteger(raw.coins) && raw.coins >= 0 && Array.isArray(raw.owned))
      state = { coins: raw.coins, owned: raw.owned.filter((k) => prices[k] > 0) };
  } catch {}
  function save() {
    try {
      storage.setItem(storageKey, JSON.stringify(state));
      saved = true;
    } catch {
      saved = false;
    }
  }
  save();
  const owns = (k) => prices[k] === 0 || state.owned.includes(k);
  const change = (n) => {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(n + state.coins) || n + state.coins < 0)
      return false;
    state.coins += n;
    save();
    return true;
  };
  const paid = new WeakMap();
  return {
    get coins() {
      return state.coins;
    },
    get saved() {
      return saved;
    },
    owns,
    buy(k) {
      if (owns(k) || !prices[k] || state.coins < prices[k]) return false;
      state.owned.push(k);
      return change(-prices[k]);
    },
    reward(g) {
      if (g.win === null) return 0;
      if (paid.has(g)) return paid.get(g);
      const amount =
        g.win === 2
          ? 5
          : !g.vsBot
            ? 10
            : g.win === 0
              ? g.chosenBot
                ? 10
                : 30
              : state.coins < 10
                ? 5
                : 0;
      paid.set(g, amount);
      change(amount);
      return amount;
    },
    stake(n) {
      if (!bets.includes(n) || !change(-n)) return null;
      let open = true;
      return (multiplier) => {
        if (!open || !Number.isFinite(multiplier) || multiplier < 0 || multiplier > 18)
          return false;
        open = false;
        return change(Math.round(n * multiplier));
      };
    },
  };
}
export function roulette(n, color) {
  return (n === 0 ? 'green' : n % 2 ? 'red' : 'black') === color ? (n === 0 ? 18 : 2) : 0;
}
export function slots(roll) {
  return [0, 6, 1, 0][new Set(roll).size];
}
export const survives = (roll, x) => roll < 0.95 / x;
let storage;
try {
  storage = globalThis.localStorage;
} catch {}
export const bank = wallet(storage);
