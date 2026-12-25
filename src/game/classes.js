import { all, col, row, piecesOf, free, dist, record, side, squareName, put } from './board.js';
import { pick, shuffle } from './random.js';

// Карточки выбора, личное меню и справочник используют один текст.
export const classes = {
  khan: {
    name: 'Чингисхан',
    icon: 'horse',
    short: 'Затопи доску волнами коней.',
    perk: 'Кони ходят на любую пустую или вражескую клетку. В раундах 1–3 пожертвуй фигурой. Начни волну ближе к врагу и переживи погоню. Восемь коней сразу переходят на твою сторону.',
    risk: 'Троянский конь съест табун. Если волна накроет обоих, проиграет призвавший.',
  },
  trojan: {
    name: 'Троянский конь',
    icon: 'ufo',
    short: 'Спрячь короля во вражеском отряде.',
    perk: 'Кони ходят на любую пустую или вражескую клетку. Твой король носит цвет врага. Он прячется в одном из его коней, а в армии пешек — под одной из двух крайних пешек переднего ряда. Табун, Восемь коней и «Конный рейд» приносят тебе победу. С 3-го раунда ударь в спину, если шпион соседствует с королём.',
    risk: 'Гибель шпиона — поражение. Его ход оставляет след. При потере двойника на доске шпион раскрывается и становится обычным королём. Засада и удар в спину пропадают.',
  },
  eight: {
    name: 'Восемь коней',
    icon: 'clone',
    short: 'Окружи короля и поймай его конём.',
    perk: 'Кони ходят на любую пустую или вражескую клетку. Один раз призови восемь коней на свободные поля у чужого короля. После призыва взятие короля конём сразу приносит победу. Против Петра I отряд мгновенно находит настоящего царя.',
    risk: 'Дебют Чингисхана сразу побеждает твой класс. Троянский конь перехватит призванный отряд.',
  },
  pushkin: {
    name: 'Пушкин',
    icon: 'fire',
    short: 'Вызови короля на дуэль в любой ход.',
    perk: 'Один раз предложи дуэль. Если соперник согласится, ты сделаешь первый ход. Отказ стоит сопернику двойника. Если двойника нет, ты получишь +1 жизнь в финале. Вызов сразу побеждает Наполеона.',
    risk: 'В ответ на вызов Генералиссимус отправит танк. Пушкин сразу проиграет.',
  },
  general: {
    name: 'Генералиссимус',
    icon: 'train',
    short: 'Отбей вызов Пушкина танком.',
    perk: 'Танк сразу отбивает вызов Пушкина. С 3-го раунда открой огонь, если ладья или король на одной горизонтали или вертикали с чужим королём и между ними никого нет.',
    risk: 'Поджог тыла Наполеоном взорвёт боезапас. Не давай ему начать наступление.',
  },
  napoleon: {
    name: 'Наполеон',
    icon: 'bomb',
    short: 'Подожги тыл и отрежь пути отхода.',
    perk: 'Продвинь любую фигуру на половину врага. Один раз подожги его домашний ряд. Уцелеют короли. Две потери лишат врага двойника. Победи сразу, если король один держит этот ряд или ты воюешь с Генералиссимусом.',
    risk: 'Пушкин побеждает тебя вызовом. Соперник может увести короля или оставить рядом охрану.',
  },
  peter: {
    name: 'Пётр I',
    icon: 'pawn',
    short: 'Проведи тайного царя до края доски.',
    perk: 'Одна из твоих пешек — настоящий царь. Доведи её до последнего ряда обычным ходом и победи. При взятии двойника царь раскрывается на своей клетке. Сохрани двойника до дуэли и получи +1 жизнь.',
    risk: 'Потеря тайной фигуры до раскрытия или призыв Восьми коней против тебя означает поражение.',
  },
  mask: {
    name: 'Масочник',
    icon: 'swap',
    short: 'Заставь врага поставить мат самому себе.',
    perk: 'Короли тайно меняются личностями. Подставь своего видимого короля под взятие на защищённой клетке. Враг откроет там собственного короля. Забери его следующим ходом. Ничья тоже твоя. Если короли рядом, взорви обе короны, чтобы получить ничью.',
    risk: 'Если ответного взятия нет, соперник сразу побеждает. Уничтожишь второго короля до ловушки или выиграешь обычный финал — проиграешь.',
  },
};
export const startingClasses = Object.keys(classes);
export const cavalry = (k) => ['khan', 'trojan', 'eight'].includes(k);
export const labels = {
  khan: 'Выпустить табун',
  eight: 'Призвать восемь коней',
  pushkin: 'Вызвать на дуэль',
  general: 'Выстрелить из танка',
  napoleon: 'Поджечь тыл',
  trojan: 'Ударить в спину',
  mask: 'Взорвать обе короны',
  inspect: 'Разоблачить шпиона',
  accept: 'Принять вызов',
  decline: 'Отказаться',
};
export const king = (g, c) => piecesOf(g, c, 'K')[0];
export const secretSquare = (g, c) => g.board.findIndex((p) => p && p.id === g.secrets?.[c]);
export function suspects(g, c) {
  const horses = piecesOf(g, c, 'N');
  if (horses.length) return horses;
  const pawns = piecesOf(g, c, 'P').sort((a, b) => (c ? row(b) - row(a) : row(a) - row(b)));
  const front = pawns.filter((i) => row(i) === row(pawns[0]));
  return [...new Set([front[0], front[front.length - 1]].filter(Number.isInteger))];
}
export function assignClasses(g, roles) {
  if (roles.length !== 2 || roles.some((k) => !Object.prototype.hasOwnProperty.call(classes, k)))
    throw new RangeError('Выберите два класса');
  g.roles = roles.slice();
  g.used = [false, false];
  g.inspected = [false, false];
  g.secrets = [null, null];
  g.extra = [0, 0];
  for (const c of roles[1] === 'trojan' ? [1, 0] : [0, 1]) {
    const role = roles[c];
    if (role === 'trojan' || role === 'peter') {
      const host = pick(
        role === 'trojan'
          ? suspects(g, 1 - c)
          : piecesOf(g, c, 'P').filter((i) => g.board[i].id !== g.secrets[1 - c]),
      );
      g.secrets[c] = g.board[host].id;
      g.doubles[c] = true;
    }
  }
  // Идентификаторы королей переходят под чужой цвет. Цвета и ходы остаются публичными.
  if (roles.filter((k) => k === 'mask').length === 1) {
    const a = g.board[king(g, 0)],
      b = g.board[king(g, 1)];
    [a.id, b.id] = [b.id, a.id];
  }
}
export function conclude(g, winner, reason, trap = false) {
  if (g.roles && !trap) {
    const masks = [0, 1].filter((c) => g.roles[c] === 'mask');
    if (masks.length === 2) {
      winner = 2;
      reason = 'Две маски. Никто не раскрыл ловушку, ничья.';
    } else if (winner === 2 && masks.length) {
      winner = masks[0];
      reason = 'Ничья досталась Масочнику!';
    } else if (g.roles[winner] === 'mask') {
      winner = 1 - winner;
      reason = 'Масочник нарушил условие. Нужна ничья или ответное взятие.';
    }
  }
  g.win = winner;
  g.reason = reason;
  record(g, reason, 'event');
}
export function tankLine(g, c) {
  const to = king(g, 1 - c);
  if (to === undefined) return false;
  return [king(g, c), ...piecesOf(g, c, 'R')].some((i) => {
    if (i === undefined || (row(i) !== row(to) && col(i) !== col(to))) return false;
    const step = Math.sign(to - i) * (row(i) === row(to) ? 1 : 8);
    for (let j = i + step; j !== to; j += step) if (g.board[j]) return false;
    return true;
  });
}
export function classActions(g) {
  if (!g.roles || g.khan || g.duel || g.bout || g.win !== null || g.reply) return [];
  if (g.challenge !== undefined) return [{ ability: 'accept' }, { ability: 'decline' }];
  const c = g.color,
    k = g.roles[c],
    out = [];
  if (
    !g.used[c] &&
    ((k === 'eight' && free(g).length >= 8) ||
      k === 'pushkin' ||
      (k === 'mask' && dist(king(g, c), king(g, 1 - c)) === 1) ||
      (k === 'general' && g.round >= 3 && tankLine(g, c)) ||
      (k === 'napoleon' && piecesOf(g, c).some((i) => (c ? row(i) >= 4 : row(i) < 4))) ||
      (k === 'trojan' &&
        g.round >= 3 &&
        secretSquare(g, c) >= 0 &&
        dist(secretSquare(g, c), king(g, 1 - c)) === 1))
  )
    out.push({ ability: k });
  if (!g.inspected[c])
    for (const to of piecesOf(g, c))
      if (g.board[to].kind !== 'K') out.push({ ability: 'inspect', to });
  return out;
}
export function resolveSecretLoss(g, chaos = false) {
  if (!g.roles || g.win !== null || g.duel || g.khan) return false;
  const lost = [];
  for (const c of [0, 1]) {
    if (g.secrets[c] === null || secretSquare(g, c) >= 0) continue;
    const host = g.roles[c] === 'trojan' ? 1 - c : c;
    if (chaos) {
      const pool = piecesOf(g, host).filter(
        (i) => g.board[i].kind !== 'K' && g.board[i].id !== g.secrets[1 - c],
      );
      if (pool.length) {
        g.secrets[c] = g.board[pick(pool)].id;
        continue;
      }
    }
    lost.push(c);
  }
  if (!lost.length) return false;
  conclude(
    g,
    lost.length === 2 ? 2 : 1 - lost[0],
    lost.length === 2
      ? 'Оба тайных короля погибли.'
      : classes[g.roles[lost[0]]].name + ' потерял тайного короля.',
  );
  return true;
}
export function intercept(g, ability) {
  if (!g.roles) return;
  const c = g.color,
    e = 1 - c,
    enemy = g.roles[e];
  if (enemy === 'trojan' && g.secrets[e] !== null && ['khan', 'eight', 'horse'].includes(ability)) {
    const host = secretSquare(g, e);
    g.doubles[e] = false;
    g.ambush = host;
    const hit = piecesOf(g, c, 'N').filter((i) => i !== host);
    for (const i of hit) g.board[i] = null;
    const decoy = king(g, e);
    if (decoy !== undefined) g.board[decoy] = null;
    if (host >= 0) {
      g.board[host].color = e;
      g.board[host].kind = 'K';
      g.last = [host];
    }
    conclude(
      g,
      e,
      'Троянский конь на ' + squareName(host) + ' поглотил всю конницу. Шпион — настоящий король!',
    );
    return hit;
  }
  if ((ability === 'eight' && enemy === 'khan') || (ability === 'khan' && enemy === 'eight')) {
    conclude(g, ability === 'khan' ? c : e, 'Чингисхан подчинил себе Восемь коней.');
    return [];
  }
}
export function useClass(g, { ability: k, to }) {
  const c = g.color,
    e = 1 - c,
    enemy = g.roles[e];
  record(g, side[c] + ' · ' + labels[k] + (k === 'inspect' ? ' · ' + squareName(to) : ''), 'event');
  g.last = [];
  if (k === 'inspect') {
    g.inspected[c] = true;
    g.board[to] = null;
    g.last = [to];
    return [to];
  }
  g.used[c] = true;
  if (k === 'mask') {
    const hit = [king(g, 0), king(g, 1)];
    for (const i of hit) g.board[i] = null;
    record(g, 'Масочник взорвал обе короны.', 'event');
    conclude(g, 2, 'Оба короля погибли.');
    return hit;
  }
  if (k === 'eight') {
    if (enemy === 'peter') conclude(g, c, 'Восемь коней нашли Петра I среди пешек.');
    else {
      const target = king(g, e);
      const zone = shuffle(free(g))
        .sort((a, b) => dist(a, target) - dist(b, target))
        .slice(0, 8);
      for (const i of zone) put(g, i, c, 'N');
      g.last = zone;
    }
  }
  if (k === 'trojan')
    conclude(g, c, 'Тайный король нанёс удар в спину с ' + squareName(secretSquare(g, c)) + '!');
  if (k === 'pushkin') {
    if (enemy === 'general') conclude(g, e, 'Ответ Генералиссимуса! На дуэль приехал танк.');
    else if (enemy === 'napoleon')
      conclude(g, c, 'Пушкин сорвал поход Наполеона вызовом на дуэль.');
    else g.challenge = c;
  }
  if (k === 'general') conclude(g, c, 'Прямое попадание танка по королю!');
  if (k === 'napoleon') {
    const back = all.filter((i) => row(i) === (c ? 7 : 0));
    const isolated =
      back.includes(king(g, e)) && back.filter((i) => g.board[i]?.color === e).length === 1;
    if (isolated || enemy === 'general')
      conclude(
        g,
        c,
        isolated
          ? 'Одинокий король попал в огненную ловушку.'
          : 'Наполеон взорвал боезапас Генералиссимуса.',
      );
    const hit = back.filter((i) => g.board[i] && g.board[i].kind !== 'K');
    const losses = hit.filter((i) => g.board[i].color === e).length;
    if (losses >= 2 && g.doubles[e] && g.win === null) {
      g.doubles[e] = false;
      record(g, 'Пожар лишил врага двойника.', 'event');
    }
    for (const i of hit) g.board[i] = null;
    g.last = hit;
    return hit;
  }
  return [];
}
