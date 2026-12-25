import { classActions, cavalry } from '../game/classes.js';
import { renderActions } from './actions.js';
import { renderOpening, renderHerd } from './khan.js';
import { incoming, offerings, escapes } from '../game/khan.js';
import { all, col, row, squareName, ring, names, side, piecesOf } from '../game/board.js';
import { events } from '../game/events.js';
import { weapons, targets } from '../game/abilities.js';
import { moves } from '../game/moves.js';
import { canShoot } from '../game/duel.js';
import { piece, pic } from './art.js';
import { $, cells } from './dom.js';

export function createRenderer({ ui, myMove, config, entries, result, play, showMoves }) {
  function selected() {
    if (ui.inspect)
      return classActions(ui.game)
        .filter((a) => a.ability === 'inspect')
        .map((a) => a.to);
    if (ui.offering) return offerings(ui.game);
    if (ui.game.khan) return escapes(ui.game, piecesOf(ui.game, ui.game.color, 'K')[0]);
    return ui.usingPower
      ? targets(ui.game, ui.game.items[ui.game.color], ui.selected)
      : ui.selected >= 0
        ? moves(ui.game, ui.selected)
        : [];
  }
  function renderBoard() {
    ui.legal = myMove() ? selected() : [];
    let threat =
      ui.inspect || ui.game.reply || ui.offering || ui.game.bout
        ? []
        : ui.game.khan
          ? incoming(ui.game)
          : ui.game.duel
            ? (!ui.game.edge || ui.game.edge < 3) && ui.game.round % 2 === 0
              ? all.filter((i) => ring(i) === ui.game.edge)
              : []
            : ui.game.event.squares;
    for (let i of all) {
      let x = col(i),
        y = row(i),
        b = cells[i],
        p = ui.game.board[i],
        danger = threat.includes(i),
        label = squareName(i);
      b.className =
        'sq' +
        ((x + y) % 2 ? '' : ' l') +
        (p ? ' filled' : '') +
        (myMove() &&
        p &&
        p.color === ui.game.color &&
        !ui.usingPower &&
        !ui.offering &&
        (!ui.game.khan || p.kind === 'K')
          ? ' mine'
          : '') +
        (i === ui.selected ? ' sel' : '') +
        (ui.game.last.includes(i) ? ' last' : '') +
        (danger ? ' warn' : '') +
        (ui.legal.includes(i)
          ? ui.inspect || ui.usingPower || ui.offering
            ? ' aim'
            : ' go'
          : '') +
        (ui.game.duel && ring(i) < ui.game.edge ? ' dead' : '');
      b.innerHTML =
        (x === 0 ? '<small>' + (8 - y) + '</small>' : '') +
        (y === 7 ? '<small class="col">' + 'abcdefgh'[x] + '</small>' : '') +
        (p ? piece(p.kind, p.color) : '') +
        (p && p.kind === 'K' && !ui.game.duel && ui.game.doubles[p.color]
          ? '<b class="spare">★</b>'
          : '') +
        (danger && (ui.game.khan || ui.game.duel || ui.game.event.type !== 'twist')
          ? '<i>!</i>'
          : '');
      if (p) label += ' · ' + side[p.color] + ' · ' + names[p.kind];
      if (p && p.kind === 'K' && !ui.game.duel && ui.game.doubles[p.color])
        label += ' · Есть двойник';
      if (ui.game.khan && ui.game.win === null) {
        const { times, wave } = ui.game.khan;
        label += times[i] < wave ? ' · Табун' : ' · Волна ' + times[i];
        if (times[i] < wave) b.classList.add('herd');
      } else if (danger) label += ' · Зона события';
      b.setAttribute('aria-label', label);
      b.title = label;
    }
  }
  function render() {
    if (ui.game.khan && myMove()) ui.selected = piecesOf(ui.game, ui.game.color, 'K')[0];
    $('power').className = 'card';
    renderOpening(ui, myMove, render, showMoves);
    renderBoard();
    if (ui.game.bout) {
      $('turn').innerHTML = '<div class="player">Всем к доске!</div>';
      $('forecast').innerHTML =
        '<div class="tag">Вместо события</div><h2>Дебют Майка Тайсона</h2><p>Пешки выясняют отношения. Остальные занимают места.</p>';
      $('power').innerHTML =
        '<div class="tag">Приз за победу</div><div class="art">' +
        piece('Q', 0) +
        '</div><h2>Корона ферзя</h2><p>Проигравшая пешка покинет доску.</p>';
      return journal();
    }
    let color = ui.game.color,
      ability = ui.game.items[color],
      r = ui.game.round,
      busy = ui.vsBot && color,
      ended = ui.game.win !== null,
      shot = canShoot(ui.game),
      wp = weapons[ability],
      armed = !ui.game.cooldown[color] && targets(ui.game, ability).length > 0;
    ui.skippable =
      !ended &&
      !ui.game.duel &&
      !armed &&
      !piecesOf(ui.game, color).some((i) => moves(ui.game, i).length);
    let hint = ended
      ? 'Партия завершена'
      : ui.locked
        ? ''
        : ui.skippable
          ? 'Нет доступных ходов'
          : ui.usingPower
            ? ui.selected < 0
              ? wp[3]
              : ability === 'rock'
                ? 'Куда запустить фигуру?'
                : 'Куда перенести пленника?'
            : ui.game.duel
              ? shot
                ? 'Есть цель! Стреляй или отступай.'
                : 'Встань на одну линию с врагом'
              : ui.game.rule
                ? {
                    chicken: 'Все ходят буквой Г. Конные перки действуют.',
                    warp: 'Прыгай на любое пустое поле!',
                    blast: 'Взятие взорвёт квадрат 3 × 3!',
                  }[ui.game.rule]
                : ui.selected < 0
                  ? 'Выбери фигуру или способность'
                  : ui.legal.length
                    ? 'Выбери клетку для хода'
                    : 'У этой фигуры нет ходов';
    if (
      myMove() &&
      !ui.usingPower &&
      !ui.inspect &&
      !ui.offering &&
      !ui.game.khan &&
      !ui.game.duel &&
      !ui.game.reply &&
      ui.game.board[ui.selected]?.kind === 'N' &&
      cavalry(ui.game.roles[color])
    )
      hint =
        'Конь · любая свободная клетка или враг' +
        (ui.game.rule === 'blast' ? ' · взрыв 3×3!' : '');
    let title = ended
      ? 'Финал'
      : busy
        ? 'Ход бота'
        : ui.vsBot
          ? 'Твой ход'
          : color
            ? 'Ход чёрных'
            : 'Ход белых';
    $('turn').innerHTML =
      '<div class="bar"><div class="player">' +
      piece(ui.game.khan || ui.game.duel ? 'K' : 'P', color) +
      title +
      '</div><button id="match" class="mini">' +
      (ui.vsBot ? 'С ботом' : 'Вдвоём') +
      ' ▾</button></div><div id="hint">' +
      hint +
      '</div>';
    $('match').onclick = config;
    if (!ended && (ui.inspect || ui.game.challenge !== undefined || ui.game.reply)) {
      const answer = ui.game.challenge !== undefined,
        reply = ui.game.reply;
      $('hint').textContent = answer
        ? 'Тебя вызывают на дуэль!'
        : reply
          ? 'Забери короля на ' + squareName(reply[0].to)
          : 'Нажми на подозреваемого';
      $('forecast').innerHTML =
        '<div class="tag">Особый ход</div><h2>' +
        (answer ? 'Вызов Пушкина' : reply ? 'Маска сорвана!' : 'Проверка на шпиона') +
        '</h2><p>' +
        (answer
          ? 'Пушкин выстрелит или шагнёт первым. Отказ сохранит твой ход.'
          : reply
            ? 'Соперник атаковал своего короля. Ответь взятием и выиграй.'
            : 'Убери свою фигуру. Если это тайный король противника, ты победил.') +
        '</p>';
      $('power').innerHTML = answer
        ? '<h2>Принять вызов?</h2><p>' +
          (ui.game.doubles[color] ? 'Отказ стоит двойника.' : 'Отказ даст Пушкину +1 жизнь.') +
          '</p><div class="choice"><button id="accept" class="on">Принять</button><button id="decline">Отказ</button></div>'
        : reply
          ? '<h2>Последний ход</h2><p>Бей обычным ходом. Выбери подсвеченного короля.</p>'
          : '<h2>Одна попытка</h2><p>Фигура погибнет даже при ошибке.</p><button class="btn hot" id="cancel">Отмена</button>';
      if (answer)
        for (const ability of ['accept', 'decline']) {
          $(ability).disabled = !myMove();
          $(ability).onclick = () => play({ ability });
        }
      if (ui.inspect) $('cancel').onclick = () => $('moveMenu').click();
      return journal();
    }
    if (ui.game.khan || ui.offering) {
      renderHerd(ui, myMove, play, result);
      return journal();
    }
    let card = $('forecast'),
      event = ui.game.event.type,
      ev =
        event === 'end'
          ? [
              'Судный день',
              'Армии исчезнут. У кого дороже оставшиеся фигуры, тому лишняя жизнь в дуэли.',
              'fire',
            ]
          : events[event];
    if (!ui.game.duel)
      card.innerHTML =
        '<div class="tag">Раунд ' +
        r +
        '/9 · После чёрных</div><div class="art">' +
        pic(ev[2]) +
        '</div><h2>' +
        ev[0] +
        '</h2><p>' +
        ev[1].replace('%s', ui.game.event.arg) +
        '</p>';
    else
      card.innerHTML =
        '<div class="tag">Дуэль · Раунд ' +
        r +
        '</div><div class="health">' +
        [0, 1]
          .map(
            (i) => '<span>' + piece('K', i) + '♥'.repeat(Math.max(0, ui.game.hp[i])) + '</span>',
          )
          .join('') +
        '</div><p>' +
        (ui.game.edge === 3
          ? 'Дальше отступать некуда. Только огонь!'
          : r % 2
            ? 'Через раунд край поля сгорит. Прыгай на 1–2 клетки.'
            : 'После хода ' +
              (ui.game.duelFirst ? 'белых' : 'чёрных') +
              ' край сгорит. Кто останется там, потеряет жизнь!') +
        '</p>';
    if (!ended && !ui.game.duel && !ui.usingPower) {
      renderActions(ui, myMove, play, render);
      return journal();
    }
    let panel = $('power');
    panel.className = 'card' + (ui.usingPower ? ' active' : '');
    let data = ui.game.duel
      ? [
          'Огненный шар',
          'Бьёт по ряду, столбцу или диагонали. Попадание отбрасывает врага.',
          'fire',
        ]
      : wp;
    let action = ended
      ? 'Итоги партии'
      : ui.skippable
        ? 'Пропустить ход'
        : busy
          ? 'Бот думает…'
          : ui.game.duel
            ? shot
              ? 'Выстрелить!'
              : 'Вне прицела'
            : ui.usingPower
              ? 'Отменить'
              : ui.game.cooldown[color]
                ? 'Зарядка · ' +
                  ui.game.cooldown[color] +
                  (ui.game.cooldown[color] === 2 ? ' хода' : ' ход')
                : armed
                  ? 'Применить'
                  : 'Нет цели';
    panel.innerHTML =
      '<div class="tag">' +
      (ui.game.duel
        ? 'Оружие'
        : ui.game.cooldown[color]
          ? 'Следующая способность'
          : 'Вместо хода') +
      '</div><div class="art">' +
      pic(data[2]) +
      '</div><h2>' +
      data[0] +
      '</h2><p>' +
      data[1] +
      '</p><button class="btn hot" id="use">' +
      action +
      '</button>';
    $('use').disabled = !ended && (!myMove() || (!ui.skippable && !(ui.game.duel ? shot : armed)));
    $('use').onclick = () => {
      if (ended) return result();
      if (ui.skippable) return play({ ability: 'pass' });
      if (ui.game.duel)
        return play({
          ability: 'shot',
          from: piecesOf(ui.game, color)[0],
          to: piecesOf(ui.game, 1 - color)[0],
        });
      ui.usingPower = !ui.usingPower;
      ui.selected = -1;
      render();
    };
    journal();
  }
  function journal() {
    $('entries').innerHTML = entries(4);
    let entriesBox = $('entries');
    for (let el of entriesBox.children)
      if (el.getBoundingClientRect().bottom > $('journal').getBoundingClientRect().bottom + 1)
        el.style.visibility = 'hidden';
  }
  return render;
}
