import { firstWave } from '../game/khan.js';
import { areaOfEffect, damageZone } from '../game/abilities.js';
import { board, overlay, sheet, cells } from './dom.js';

export function bindInput({ ui, myMove, select, render, closePanel }) {
  function clearDrag() {
    if (ui.drag && ui.drag.ghost) {
      ui.drag.ghost.remove();
      let el = cells[ui.drag.i].querySelector('svg');
      if (el) el.style.opacity = '';
    }
    ui.drag = null;
  }
  function indexAt(e) {
    let el = document.elementFromPoint(e.clientX, e.clientY),
      q = el && el.closest('.sq');
    return q ? Number(q.dataset.i) : -1;
  }
  board.onpointerdown = (e) => {
    if (e.button !== 0 || !myMove()) return;
    let i = indexAt(e);
    if (i < 0) return;
    e.preventDefault();
    clearDrag();
    ui.drag = {
      i,
      x: e.clientX,
      y: e.clientY,
      can:
        !ui.inspect &&
        !ui.offering &&
        (!ui.game.khan || ui.game.board[i]?.kind === 'K') &&
        !ui.usingPower &&
        ui.game.board[i] &&
        ui.game.board[i].color === ui.game.color,
    };
  };
  function preview(i) {
    for (let q of board.querySelectorAll('.preview')) q.classList.remove('preview');
    if (!ui.legal.includes(i)) return;
    let list = ui.offering
      ? firstWave(i)
      : ui.usingPower
        ? damageZone(ui.game, ui.game.items[ui.game.color], i)
        : ui.game.rule === 'blast' && ui.game.board[i]
          ? areaOfEffect('horse', i)
          : [];
    for (let q of list) cells[q].classList.add('preview');
  }
  board.onpointerleave = () => preview(-1);
  window.addEventListener('pointermove', (e) => {
    if (ui.drag && ui.drag.can) {
      if (!ui.drag.ghost && Math.hypot(e.clientX - ui.drag.x, e.clientY - ui.drag.y) > 5) {
        ui.selected = ui.drag.i;
        render();
        let el = cells[ui.selected].querySelector('svg'),
          v = el.cloneNode(true);
        v.setAttribute('class', 'floating');
        v.style.width = cells[ui.selected].offsetWidth + 'px';
        el.style.opacity = '.2';
        document.body.appendChild(v);
        ui.drag.ghost = v;
      }
      if (ui.drag.ghost) {
        ui.drag.ghost.style.left = e.clientX + 'px';
        ui.drag.ghost.style.top = e.clientY + 'px';
      }
    }
    if (ui.offering || ui.usingPower || ui.game.rule === 'blast') preview(indexAt(e));
  });
  window.addEventListener('pointerup', (e) => {
    if (!ui.drag) return;
    let i = indexAt(e),
      d = ui.drag;
    clearDrag();
    if (d.ghost) {
      if (ui.legal.includes(i)) select(i);
      else render();
    } else if (d.i === i) select(i);
  });
  board.onclick = (e) => {
    if (e.detail === 0) {
      let sq = e.target.closest('.sq');
      if (sq) select(+sq.dataset.i);
    }
  };
  window.addEventListener('pointercancel', clearDrag);
  window.addEventListener('blur', clearDrag);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (!ui.locked || !overlay.hidden)) {
      if (!overlay.hidden) {
        e.preventDefault();
        closePanel();
      } else {
        clearDrag();
        ui.inspect = false;
        ui.offering = false;
        ui.usingPower = false;
        ui.selected = -1;
        render();
      }
    }
    if (!overlay.hidden && e.key === 'Tab') {
      let a = Array.from(sheet.querySelectorAll('button,select,summary')).filter(
        (el) => el.offsetWidth && !el.disabled,
      );
      e.preventDefault();
      a[(a.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + a.length) % a.length].focus();
    }
  });
  return clearDrag;
}
