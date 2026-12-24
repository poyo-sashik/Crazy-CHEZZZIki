import { col, row } from '../game/board.js';
import { star } from './art.js';
import { $, fx, reduce } from './dom.js';

const delay = (n) => new Promise((resolveEvent) => setTimeout(resolveEvent, n));
function effect(i, html, steps, ms) {
  if (reduce || i < 0) return;
  let v = document.createElement('div');
  v.style.left = 12.5 * col(i) + '%';
  v.style.top = 12.5 * row(i) + '%';
  v.innerHTML = html;
  fx.appendChild(v);
  let a = v.animate(steps, { duration: ms, easing: 'ease-out', fill: 'forwards' });
  a.onfinish = () => v.remove();
}
function burst(list) {
  if (!list || !list.length) return;
  $('arena').classList.remove('kick');
  void $('arena').offsetWidth;
  $('arena').classList.add('kick');
  for (let i of list)
    effect(
      i,
      star(),
      [
        { transform: 'scale(.1) rotate(-35deg)' },
        { transform: 'scale(1.3)', opacity: 1, offset: 0.34 },
        { transform: 'scale(.6) rotate(45deg)', opacity: 0 },
      ],
      440,
    );
}

export { delay, effect, burst };
