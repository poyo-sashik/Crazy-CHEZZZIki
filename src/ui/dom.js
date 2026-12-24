import { all } from '../game/board.js';

const $ = (id) => document.getElementById(id),
  board = $('board'),
  fx = $('effects'),
  overlay = $('overlay'),
  sheet = $('sheet'),
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cells = all.map((i) => {
  let b = document.createElement('button');
  b.dataset.i = i;
  board.appendChild(b);
  return b;
});

export { $, board, fx, overlay, sheet, reduce, cells };
