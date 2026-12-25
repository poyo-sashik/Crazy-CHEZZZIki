import { bank } from './game/economy.js';
import { labels } from './game/classes.js';
import { settleBout } from './game/tyson.js';
import { clearCrowd, gatherCrowd, startSparring } from './ui/sparring.js';
import { animateHerd, animateAmbush } from './ui/khan.js';
import { all, col, row, piecesOf } from './game/board.js';
import { events } from './game/events.js';
import { weapons, targets } from './game/abilities.js';
import { canShoot } from './game/duel.js';
import { newGame, applyAction, endRound } from './game/match.js';
import { chooseAction } from './game/bot.js';
import { svg, piece, pic, star } from './ui/art.js';
import { $, fx, overlay, reduce, cells } from './ui/dom.js';
import { delay, effect, burst } from './ui/effects.js';

import { createDialogs } from './ui/dialogs.js';
import { bindInput } from './ui/input.js';
import { createRenderer } from './ui/render.js';

const ui = {
  game: null,
  vsBot: true,
  setup: 'pawns',
  selected: -1,
  usingPower: false,
  offering: false,
  locked: false,
  session: 0,
  legal: [],
  drag: null,
  skippable: false,
};
const { config, entries, result, closePanel, showMoves } = createDialogs({
  ui,
  clearDrag: () => clearDrag(),
  start,
  play,
  render: () => render(),
});
const render = createRenderer({ ui, myMove, config, entries, result, play, showMoves });
const clearDrag = bindInput({ ui, myMove, select, render, closePanel });

const uiIcon = (d) => svg('<path d="' + d + '"/>');
$('brand').innerHTML =
  star() + '<span class="wordmark">Crazy Che<em>zz</em><small>Безумные шахматы</small></span>';
$('rules').insertAdjacentHTML(
  'afterbegin',
  uiIcon('M25 25a8 8 0 1 1 11 7q-4 2-4 6m0 8v.1M6 32a26 26 0 1 0 52 0a26 26 0 1 0-52 0'),
);
$('reset').insertAdjacentHTML('afterbegin', uiIcon('M32 10v44M10 32h44'));
function start(roles) {
  ui.inspect = false;
  ui.session++;
  ui.ring?.stop();
  ui.ring = null;
  clearCrowd();
  ui.offering = false;
  ui.locked = false;
  ui.usingPower = false;
  ui.selected = -1;
  clearDrag();
  closePanel();
  ui.game = newGame(ui.setup, roles);
  ui.game.vsBot = ui.vsBot;
  ui.game.chosenBot = !!ui.botRole;
  fx.innerHTML = '';
  $('toast').hidden = true;
  render();
}
function myMove() {
  return !ui.locked && ui.game.win === null && !(ui.game.color && ui.vsBot);
}
function select(i) {
  if (!myMove() || !overlay.hidden || i < 0) return;
  if (ui.inspect) {
    if (ui.legal.includes(i)) play({ ability: 'inspect', to: i });
    return;
  }
  if (ui.offering) {
    if (ui.legal.includes(i)) play({ ability: 'khan', to: i });
    return;
  }
  if (ui.game.khan) {
    if (ui.legal.includes(i)) play({ from: piecesOf(ui.game, ui.game.color, 'K')[0], to: i });
    return;
  }
  if (ui.legal.includes(i)) {
    let ability = ui.usingPower ? ui.game.items[ui.game.color] : undefined;
    if ((ability === 'rock' || ability === 'kidnap') && ui.selected < 0) {
      ui.selected = i;
      render();
      return;
    }
    play({ from: ui.selected < 0 ? undefined : ui.selected, to: i, ability });
    return;
  }
  if (
    ui.game.duel &&
    canShoot(ui.game) &&
    ui.game.board[i] &&
    ui.game.board[i].color !== ui.game.color
  ) {
    $('use').click();
    return;
  }
  if (ui.usingPower) {
    if (i === ui.selected) ui.selected = -1;
    else if (
      (ui.game.items[ui.game.color] === 'rock' || ui.game.items[ui.game.color] === 'kidnap') &&
      targets(ui.game, ui.game.items[ui.game.color]).includes(i)
    )
      ui.selected = i;
  } else
    ui.selected =
      i !== ui.selected && ui.game.board[i] && ui.game.board[i].color === ui.game.color ? i : -1;
  render();
}
async function announce(txt, ms, id) {
  let toast = $('toast');
  toast.textContent = txt;
  toast.hidden = false;
  if (!reduce)
    toast.animate(
      [
        { scale: '.6', opacity: 0 },
        { scale: '1', opacity: 1 },
      ],
      { duration: 160 },
    );
  await delay(ms);
  if (ui.session === id) toast.hidden = true;
}

// Перезапуск меняет номер партии. Устаревшие анимации и бот прерываются после await.
async function play(a) {
  let id = ui.session,
    color = ui.game.color,
    was = ui.game.duel,
    { from, to, ability } = a;
  ui.locked = true;
  ui.inspect = false;
  ui.selected = -1;
  ui.usingPower = false;
  clearDrag();
  render();
  if (ability === 'khan' || ui.game.khan) {
    if (ability === 'khan') {
      await announce('Дебют Чингисхана!', reduce ? 100 : 580, id);
    } else if (from !== to && !reduce) {
      cells[from].querySelector('svg').style.opacity = 0;
      effect(
        from,
        piece('K', color),
        [
          { transform: 'translate(0,0)' },
          {
            transform:
              'translate(' +
              (col(to) - col(from)) * 100 +
              '%,' +
              (row(to) - row(from)) * 100 +
              '%)',
          },
        ],
        160,
      );
      await delay(160);
    }
    if (id !== ui.session) return;
    const hit = applyAction(ui.game, a);
    ui.offering = false;
    if (ui.game.ambush !== undefined) {
      await animateAmbush(ui.game, ability, () => id === ui.session);
      if (id !== ui.session) return;
      render();
      await announce('Троянский конь!', 500, id);
    } else if (ui.game.khan) await animateHerd(ui.game, a, hit, () => ui.session === id);
    else {
      burst(hit);
      await announce(ui.game.reason, 840, id);
    }
    if (id !== ui.session) return;
    render();
    return finishTurn(id);
  }
  if (labels[ability]) {
    await announce(labels[ability], reduce ? 60 : 480, id);
    if (id !== ui.session) return;
  } else if (ability !== 'pass') {
    let fire = ability === 'shot' || ability === 'rock',
      v = fire
        ? pic('fire')
        : ability
          ? pic(weapons[ability][2])
          : piece(ui.game.board[from].kind, color);
    let move =
      from !== undefined
        ? 'translate(' + (col(to) - col(from)) * 100 + '%,' + (row(to) - row(from)) * 100 + '%)'
        : 'translateY(0)';
    if (!ability) cells[from].querySelector('svg').style.opacity = 0;
    let ms = fire ? 460 : ability ? 330 : 190;
    effect(
      from === undefined ? to : from,
      v,
      [
        { transform: from === undefined ? 'translateY(-360%) rotate(-60deg)' : 'translate(0,0)' },
        { transform: move },
      ],
      ms,
    );
    if (ability && ability !== 'shot') announce(weapons[ability][0] + '!', ms, id);
    await delay(reduce ? 60 : ms);
    if (id !== ui.session) return;
  }
  let hit = applyAction(ui.game, a);
  if (ui.game.ambush !== undefined) {
    await animateAmbush(ui.game, ability, () => id === ui.session);
    if (id !== ui.session) return;
  }
  burst(hit);
  render();
  if (ui.game.win !== null || ui.game.challenge !== undefined || ui.game.reply)
    return finishTurn(id);
  if (ui.game.bout) {
    await gatherCrowd(ui.game);
    if (ui.session !== id) return;
    clearCrowd();
    ui.ring = startSparring(ui.game, () => {
      if (ui.session !== id) return;
      ui.ring = null;
      settleBout(ui.game);
      finishTurn(id);
    });
    return;
  }
  if (!ui.game.duel && ui.game.saved) {
    await announce(ui.game.saved, 840, id);
    if (id !== ui.session) return;
  }
  if ((ability === 'decline' ? ui.game.color === 0 : color === 1) && !ui.game.duel) {
    await delay(330);
    if (id !== ui.session) return;
    let ev = ui.game.event,
      txt = ev.type === 'end' ? 'Судный день' : events[ev.type][0];
    if (ev.type === 'train')
      effect(
        ev.squares[0],
        pic('train'),
        [
          { transform: 'translate(0,0)' },
          {
            transform:
              row(ev.squares[0]) === row(ev.squares[1]) ? 'translateX(700%)' : 'translateY(700%)',
          },
        ],
        520,
      );
    if (['meteor', 'ufo'].includes(ev.type))
      effect(
        ev.squares[Math.floor(ev.squares.length / 2)],
        pic(events[ev.type][2]),
        [{ transform: 'translateY(-440%) scale(2)' }, { transform: 'scale(1.5)' }],
        430,
      );
    await announce(txt, 650, id);
    if (id !== ui.session) return;
    let old = ui.game.board.map((v) => v && v.id);
    let affected = endRound(ui.game);
    render();
    if (ev.type !== 'twist') burst(affected);
    if (!ui.game.duel && !reduce)
      all.forEach((i) => {
        let p = ui.game.board[i];
        if (!p) return;
        let from = old.indexOf(p.id),
          el = cells[i].querySelector('svg');
        el.animate(
          [
            {
              transform:
                from < 0
                  ? 'scale(0)'
                  : 'translate(' +
                    (col(from) - col(i)) * 111 +
                    '%,' +
                    (row(from) - row(i)) * 111 +
                    '%)',
            },
            { transform: 'none' },
          ],
          { duration: 300, easing: 'ease-out' },
        );
      });
  }
  if (color === 1 && !ui.game.duel && ui.game.saved) {
    await announce(ui.game.saved, 850, id);
    if (id !== ui.session) return;
  }
  if (color === 1 && !ui.game.duel && ui.game.bonus) {
    await announce('Сюрприз! ' + ui.game.bonus, 980, id);
    if (id !== ui.session) return;
  }
  if (ui.game.duel && !was) {
    render();
    await announce('Дуэль королей!', 1000, id);
    if (id !== ui.session) return;
  }
  return finishTurn(id);
}
async function finishTurn(id) {
  if (ui.game.win !== null) {
    bank.reward(ui.game);
    await delay(ui.game.khan ? 1250 : 480);
    if (id !== ui.session) return;
    ui.locked = false;
    render();
    if (overlay.hidden) result();
    return;
  }
  ui.locked = false;
  if (ui.game.reply) ui.selected = ui.game.reply[0].from;
  else if (ui.game.khan || ui.game.duel) ui.selected = piecesOf(ui.game, ui.game.color, 'K')[0];
  render();
  if (ui.vsBot && ui.game.color) {
    await delay(840);
    while (!overlay.hidden && id === ui.session) await delay(140);
    if (id === ui.session) play(chooseAction(ui.game));
  }
}
start(['general', 'general']);
config();
