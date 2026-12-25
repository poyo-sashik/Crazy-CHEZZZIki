import { piecesOf, squareName, names, side } from '../game/board.js';
import { classes, secretSquare } from '../game/classes.js';
import { moves } from '../game/moves.js';
import { badge, info } from './draft.js';
import { piece } from './art.js';
import { $, sheet } from './dom.js';

// Пока открыто меню, выбор фигуры локален. Закрытие сохраняет состояние доски.
export function moveMenu({ ui, panel, heading, closePanel, play, render }) {
  const g = ui.game,
    c = g.color,
    k = g.roles[c];
  const normal = !g.khan && !g.duel && !g.reply;
  const origins = piecesOf(g, c).filter((i) => moves(g, i).length);
  let description = '';
  if (normal) {
    const secret = secretSquare(g, c);
    description =
      '<details class="roleInfo"><summary>' +
      badge(k) +
      classes[k].name +
      ' · мой класс</summary><p>' +
      info(k) +
      '</p>' +
      (secret < 0 ? '' : '<b>Настоящий король на ' + squareName(secret) + '</b>') +
      '</details>';
  }
  panel(
    heading('Выбрать ход') +
      '<div class="tag">' +
      side[c] +
      ' · ' +
      (g.khan
        ? 'Волна ' + g.khan.wave
        : g.reply
          ? 'Ответное взятие'
          : (g.duel ? 'Дуэль · ' : '') + 'Раунд ' + g.round) +
      '</div>' +
      (origins.length ? '<div id="steps"></div>' : '') +
      description,
  );
  sheet.className = 'moveSheet';
  function steps(from) {
    const choosing = from === undefined;
    const squares = choosing ? origins : moves(g, from);
    const box = $('steps');
    box.innerHTML =
      (choosing
        ? '<h2>Выбери фигуру</h2>'
        : '<div class="bar"><h2>' +
          names[g.board[from].kind] +
          ' ' +
          squareName(from) +
          ' →</h2>' +
          (origins.length > 1
            ? '<button id="otherPiece" class="mini">Сменить фигуру</button>'
            : '') +
          '</div>') +
      '<div class="moveSquares">' +
      squares
        .map((i) => {
          const p = g.board[i];
          const capture = !choosing && !g.khan && p && p.color !== c;
          return (
            '<button data-square="' +
            i +
            '" class="' +
            (capture ? 'capture' : '') +
            '" aria-label="' +
            (choosing ? names[p.kind] : capture ? 'Взять' : p ? 'Вытеснить' : 'На') +
            ' ' +
            squareName(i) +
            '">' +
            (p ? piece(p.kind, p.color) : '') +
            (capture ? '× ' : '') +
            squareName(i) +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    if ($('otherPiece')) $('otherPiece').onclick = () => steps();
    for (const el of box.querySelectorAll('[data-square]'))
      el.onclick = () => {
        const to = Number(el.dataset.square);
        if (choosing) return steps(to);
        closePanel();
        play({ from, to });
      };
    box.querySelector('button[data-square]')?.focus({ preventScroll: true });
  }
  if (origins.length)
    steps(
      origins.includes(ui.selected) ? ui.selected : origins.length === 1 ? origins[0] : undefined,
    );
}
