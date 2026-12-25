import { all, col, row, at, dist, ring, piecesOf, free, put, promotePawns } from './board.js';
import { randomInt, pick, shuffle } from './random.js';

const events = {
  train: [
    'Поезд без тормозов',
    'Состав снесёт всех на линии %s. Королей отбросит в случайные клетки.',
    'train',
  ],
  ufo: [
    'Угон НЛО',
    'Инопланетяне заберут фигуры с отмеченных полей. Даже короли поедут на обследование.',
    'ufo',
  ],
  meteor: [
    'Космос против всех',
    'Метеорит разнесёт отмеченный квадрат 3 × 3. Королей тоже.',
    'fire',
  ],
  swap: [
    'Обмен квартирами',
    'Короли тайно обменяются местами. Засада у чужого дворца приветствуется.',
    'swap',
  ],
  chicken: [
    'Конный грипп',
    'До конца следующего раунда все фигуры, даже короли, ходят буквой Г. Кони с перком сохраняют свободный ход.',
    'horse',
  ],
  rain: [
    'Ферзепад',
    'Обоим игрокам с неба упадёт по два ферзя. Место доставки неизвестно.',
    'crown',
  ],
  blast: [
    'Сапёр уволился',
    'В следующем раунде каждое взятие взрывает квадрат 3 × 3. Бьющий тоже погибает.',
    'bomb',
  ],
  blender: [
    'Режим отжима',
    'Все фигуры разлетятся по случайным полям. Короли ремни не пристегнули.',
    'spiral',
  ],
  civil: [
    'Бунт на корабле',
    'По три случайные фигуры с каждой стороны сменят цвет. У королей иммунитет.',
    'swap',
  ],
  zoo: [
    'Налог на роскошь',
    'Все, кроме королей, станут пешками. На крайних рядах выдадут коней.',
    'pawn',
  ],
  fall: ['Гравитация', 'Доску поставят на ребро. Все фигуры скатятся %s до упора.', 'down'],
  clone: [
    'Ксерокс сломался',
    'До четырёх фигур каждой стороны получат копию на соседнем поле.',
    'clone',
  ],
  party: [
    'Ночь оборотней',
    'Каждая фигура, кроме королей, случайно станет конём, ладьёй, слоном или ферзём.',
    'horse',
  ],
  warp: [
    'Порталы открыты',
    'В следующем раунде любая фигура может прыгнуть на любое пустое поле.',
    'spiral',
  ],
  snack: [
    'Обед великанов',
    'Оба короля съедят всех соседей. Своих тоже. Соседние короли съедят друг друга.',
    'crown',
  ],
  evac: [
    'Последний автобус',
    'У каждой стороны останутся король и один случайный телохранитель.',
    'train',
  ],
  twist: [
    'Микроволновка',
    'Центральный квадрат 4 × 4 повернётся на 90° по часовой стрелке.',
    'spiral',
  ],
  army: [
    'Военкомат',
    'На двух домашних рядах каждой стороны появится до шести случайных фигур.',
    'pawn',
  ],
  quake: [
    'Земля в иллюминаторе',
    'Все ряды сдвинутся на разное число клеток. Фигуры выйдут с другой стороны.',
    'swap',
  ],
  mines: [
    'Пол — это лава',
    'Все фигуры на отмеченных клетках сгорят. Огонь не различает цвета и титулы.',
    'fire',
  ],
};
function forecast(game) {
  if (!game.events.length) {
    game.events = shuffle(Object.keys(events));
    let first = pick(['train', 'meteor', 'rain', 'ufo', 'party', 'quake', 'mines', 'fall']);
    game.events = game.events.filter((v) => v !== first);
    game.events.push(first);
  }
  let type = game.round === 9 ? 'end' : game.events.pop(),
    squares = [],
    arg = '',
    direction = randomInt(4);
  if (type === 'train') {
    let z = 1 + randomInt(6),
      vertical = randomInt(2);
    squares = all.filter((i) => (vertical ? col(i) : row(i)) === z);
    arg = vertical ? 'abcdefgh'[z].toUpperCase() : String(8 - z);
  }
  if (type === 'meteor') {
    let p = at(1 + randomInt(6), 1 + randomInt(6));
    squares = all.filter((i) => dist(p, i) <= 1);
  }
  if (type === 'ufo') squares = shuffle(all.filter((i) => game.board[i])).slice(0, 5);
  if (type === 'mines') squares = shuffle(all).slice(0, 16);
  if (type === 'twist') squares = all.filter((i) => ring(i) >= 2);
  if (type === 'fall') arg = ['вправо', 'вниз', 'влево', 'вверх'][direction];
  game.event = { type, squares, direction, arg };
}

// Один прогноз используется для подсветки и для самого события.
function resolveEvent(game) {
  let { type, squares, direction } = game.event,
    board = game.board,
    before = board.slice(),
    scars = squares.slice();
  game.rule = '';
  if (['blast', 'chicken', 'warp'].includes(type)) game.rule = type;
  if (['ufo', 'mines', 'meteor', 'train'].includes(type))
    for (let i of squares) {
      if (type === 'train' && board[i] && board[i].kind === 'K') {
        let dest = pick(free(game).filter((q) => !squares.includes(q)));
        if (dest !== undefined) board[dest] = board[i];
      }
      board[i] = null;
    }
  if (type === 'swap') {
    let a = piecesOf(game, 0, 'K')[0],
      z = piecesOf(game, 1, 'K')[0];
    [board[a], board[z]] = [board[z], board[a]];
  }
  if (type === 'blender') game.board = shuffle(board);
  if (type === 'twist') for (let i of squares) board[at(7 - row(i), col(i))] = before[i];
  if (type === 'quake')
    for (let y = 0; y < 8; y++) {
      let delta = 1 + randomInt(7);
      for (let x = 0; x < 8; x++) board[at((x + delta) % 8, y)] = before[at(x, y)];
    }
  if (type === 'fall')
    for (let z = 0; z < 8; z++) {
      let l = all.filter((i) => (direction % 2 ? col(i) : row(i)) === z);
      if (direction < 2) l.reverse();
      let ps = l.map((i) => board[i]).filter(Boolean);
      l.forEach((q, j) => (board[q] = ps[j] || null));
    }
  for (let color = 0; color < 2; color++) {
    let a = shuffle(
      all.filter((i) => before[i] && before[i].color === color && before[i].kind !== 'K'),
    );
    if (type === 'rain') for (let q of shuffle(free(game)).slice(0, 2)) put(game, q, color, 'Q');
    if (type === 'army')
      for (let q of shuffle(free(game).filter((i) => (color ? row(i) < 2 : row(i) > 5))).slice(
        0,
        6,
      ))
        put(game, q, color, pick('PNBRQ'));
    if (type === 'evac') for (let i of a.slice(1)) board[i] = null;
    if (type === 'clone')
      for (let i of a.slice(0, 4)) {
        let q = pick(free(game).filter((j) => dist(i, j) === 1));
        if (q !== undefined) put(game, q, color, board[i].kind);
      }
    if (type === 'civil') for (let i of a.slice(0, 3)) board[i].color = 1 - color;
    if (type === 'party' || type === 'zoo')
      for (let i of a)
        board[i].kind = type === 'party' ? pick('NBRQ') : [0, 7].includes(row(i)) ? 'N' : 'P';
    if (type === 'snack') {
      let p = before.findIndex((v) => v && v.color === color && v.kind === 'K');
      for (let i of all) if (dist(p, i) === 1) board[i] = null;
    }
  }
  promotePawns(game);
  return scars;
}

export { events, forecast, resolveEvent };
