const randomInt = (n) => Math.floor(Math.random() * n),
  pick = (a) => a[randomInt(a.length)],
  shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      let j = randomInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

export { randomInt, pick, shuffle };
