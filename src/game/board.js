// Клетки нумеруются слева направо от a8 (0) до h1 (63).
const all = Array.from({ length: 64 }, (_, i) => i),
  col = (i) => i % 8,
  row = (i) => Math.floor(i / 8),
  at = (x, y) => (x >= 0 && x < 8 && y >= 0 && y < 8 ? x + 8 * y : -1),
  squareName = (i) => 'abcdefgh'[col(i)] + (8 - row(i)),
  dist = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b))),
  line = (a, b) =>
    row(a) === row(b) ||
    col(a) === col(b) ||
    Math.abs(col(a) - col(b)) === Math.abs(row(a) - row(b)),
  ring = (i) => Math.min(row(i), 7 - row(i), col(i), 7 - col(i));
const names = { P: 'Пешка', K: 'Король', Q: 'Ферзь', R: 'Ладья', B: 'Слон', N: 'Конь' },
  pieceValue = { P: 2, K: 70, Q: 9, R: 5, B: 3, N: 4 },
  side = ['Белые', 'Чёрные'];
function piecesOf(game, color, kind) {
  return all.filter(
    (i) => game.board[i] && game.board[i].color === color && (!kind || game.board[i].kind === kind),
  );
}
function material(game, color) {
  return piecesOf(game, color).reduce((sum, i) => sum + pieceValue[game.board[i].kind], 0);
}
function free(game) {
  return all.filter((i) => !game.board[i]);
}
function put(game, i, color, kind) {
  if (i >= 0 && i < 64) game.board[i] = { color, kind, id: ++game.lastId };
}
function promotePawns(game) {
  for (let i of all) {
    let p = game.board[i];
    if (p && p.kind === 'P' && row(i) === (p.color ? 7 : 0)) p.kind = 'Q';
  }
}
function record(game, msg, type = '') {
  game.log.unshift({ msg, type });
}

export {
  all,
  col,
  row,
  at,
  squareName,
  dist,
  line,
  ring,
  names,
  pieceValue,
  side,
  piecesOf,
  material,
  free,
  put,
  promotePawns,
  record,
};
