import { classes, labels, classActions } from '../game/classes.js';
import { weapons, targets } from '../game/abilities.js';
import { offerings } from '../game/khan.js';
import { openingMove } from '../game/tyson.js';
import { squareName } from '../game/board.js';
import { piece, pic } from './art.js';
import { badge } from './draft.js';
import { $ } from './dom.js';

const requirements = {
  eight: 'Нужно 8 свободных клеток',
  general: 'С раунда 3 · прямая линия до короля от ладьи или короля',
  trojan: 'С раунда 3 · шпион рядом с королём',
  mask: 'Короли должны стоять рядом',
  napoleon: 'Займи клетку на половине врага',
};
const effects = {
  eight: 'Окружить короля врага конями',
  general: 'Поразить короля врага',
  trojan: 'Убить короля шпионом',
  mask: 'Взорвать королей и забрать ничью',
  napoleon: 'Сжечь фигуры в тылу врага',
  pushkin: 'Предложить бой двух королей',
};
export function renderActions(ui, myMove, play, render) {
  const g = ui.game,
    c = g.color,
    k = g.roles[c],
    w = g.items[c],
    wp = weapons[w],
    box = $('power');
  const available = classActions(g),
    opening = openingMove(g);
  const choices = [];
  function add(key, icon, title, note, run, blocked = '') {
    choices.push({ key, icon, title, note, run, blocked });
  }
  function aim(mode) {
    ui.selected = -1;
    ui.usingPower = mode === 'power';
    ui.inspect = mode === 'inspect';
    ui.offering = mode === 'khan';
    render();
  }
  if (ui.skippable)
    add('pass', piece('K', c), 'Пропустить ход', 'Нет обычных ходов', () =>
      play({ ability: 'pass' }),
    );
  add(
    'power',
    pic(wp[2]),
    wp[0],
    wp[1],
    () => aim('power'),
    g.cooldown[c] ? 'Зарядка · ' + g.cooldown[c] : targets(g, w).length ? '' : 'Нет цели',
  );
  if (effects[k])
    add(
      'class',
      badge(k),
      labels[k],
      effects[k] + ' · сразу',
      () => play({ ability: k }),
      k === 'trojan' && g.secrets[c] === null
        ? 'Шпион уже раскрыт'
        : g.used[c]
          ? 'Уже использовано'
          : available.some((a) => a.ability === k)
            ? ''
            : requirements[k],
    );
  if (opening)
    add(
      'tyson',
      piece('P', c),
      'Дебют Майка Тайсона',
      squareName(opening.from) +
        ' → ' +
        squareName(opening.to) +
        (c ? ' · начать бой' : ' · предложить бой'),
      () => play(opening),
    );
  if (offerings(g).length)
    add(
      'khan',
      piece('N', c),
      'Дебют Чингисхана',
      (k === 'khan' ? 'Жертва' : 'Жертва и смена класса') + ' · до конца 3-го раунда',
      () => aim('khan'),
    );
  if (available.some((a) => a.ability === 'inspect'))
    add('inspect', pic('ufo'), labels.inspect, 'Убрать свою фигуру · одна попытка', () =>
      aim('inspect'),
    );
  box.className = 'card tactics';
  box.innerHTML =
    '<div class="tag">Вместо хода · ' +
    classes[k].name +
    '</div>' +
    choices
      .map(
        ({ key, icon, title, note, blocked }) =>
          '<button data-action="' +
          key +
          '" ' +
          (!myMove() || blocked ? 'disabled' : '') +
          '>' +
          icon +
          '<span><b>' +
          title +
          '</b><small>' +
          (blocked || note) +
          '</small></span></button>',
      )
      .join('');
  for (const b of box.querySelectorAll('button'))
    b.onclick = () => {
      if (myMove()) choices.find((v) => v.key === b.dataset.action).run();
    };
}
