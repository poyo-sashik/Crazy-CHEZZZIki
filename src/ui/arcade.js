import { bank, bets, roulette, slots, levels, survives } from '../game/economy.js';
import { $, sheet, reduce } from './dom.js';
import { piece } from './art.js';

const games = ['Рулетка', 'Спины', 'Ракетка'];
const notes = [
  '19 равных секторов. Красный и чёрный занимают по 9 секторов, зелёный — один. Выплата включает ставку.',
  'Три барабана, по четыре равновероятные фигуры. Пара возвращает ставку, три одинаковые дают ×6.',
  'Забери монеты до падения. Каждые 1,5 с множитель растёт. На ×10 выплата автоматическая. Шанс дойти до ×2 — 47,5%.',
];
export function arcade(panel, exit) {
  let mode = 0,
    bet = 10,
    color = 'red',
    running = false;
  function show() {
    panel(
      '<div class="bar"><h1 id="heading">Игротека</h1><button id="leave" class="btn">К классам</button></div><div class="cash" id="cash"></div><div id="tabs"></div><div id="stage"></div><div id="colors"></div><p>' +
        notes[mode] +
        '</p><div class="tag">Ставка в монетах</div><div id="bets"></div><button class="btn hot wide" id="spin"></button><p id="out" role="status"></p><details><summary>Шансы и награды</summary><p>Средний возврат на длинной дистанции составляет 94,74% в рулетке, 93,75% в спинах и 95% в ракетке при выборе фиксированной цели. Можно потерять всю ставку. У ракетки шанс достичь множителя равен 95% / множитель.</p><p>Победа над случайным ботом даёт 30 монет, над выбранным — 10. Вдвоём победитель приносит 10 в общий кошелёк. Ничья даёт 5. При балансе ниже 10 поражение от бота приносит 5. Шахматы бесплатны.</p></details>',
      true,
    );
    sheet.className = 'arcade';
    $('leave').onclick = () => {
      if (!running) exit();
    };
    const stage = $('stage'),
      spin = $('spin'),
      out = $('out');
    function group(id, list, selected, fn) {
      const parent = $(id);
      parent.innerHTML = list
        .map((v, i) => '<button aria-pressed="' + (selected === i) + '">' + v + '</button>')
        .join('');
      [...parent.children].forEach(
        (el, i) =>
          (el.onclick = () => {
            if (!running) fn(i);
          }),
      );
    }
    function controls() {
      $('cash').textContent =
        '● ' + bank.coins + ' в кошельке' + (bank.saved ? '' : ' · только до закрытия');
      group('tabs', games, mode, (i) => {
        mode = i;
        show();
      });
      group('bets', bets, bets.indexOf(bet), (i) => {
        bet = bets[i];
        controls();
      });
      if (mode === 0) {
        const colors = ['red', 'black', 'green'];
        group('colors', ['Красный ×2', 'Чёрный ×2', 'Зеро ×18'], colors.indexOf(color), (i) => {
          color = colors[i];
          controls();
        });
      }
      for (const b of sheet.querySelectorAll('button')) b.disabled = running;
      if (!running) {
        spin.disabled = bank.coins < bet;
        spin.textContent = spin.disabled
          ? bank.coins < 10
            ? 'Сыграй в шахматы за монеты'
            : 'Уменьши ставку'
          : ['Крутить', 'Сделать спин', 'Запустить'][mode] + ' · ' + bet;
      }
    }
    function rocket(x) {
      stage.innerHTML =
        '<div class="sky"><svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#192021" stroke-width="2.5" stroke-linejoin="round"><path fill="#ffda50" d="M22 39Q8 38 4 59Q24 56 26 44Z"/><path fill="#ff613d" d="M14 31L6 27Q10 15 38 18L45 27Q50 53 36 58L32 46Z"/><path fill="#fffef8" d="M13 34Q30 4 59 5Q60 34 30 51Z"/><path fill="#ff613d" d="M40 9Q49 4 59 5Q60 15 55 24Z"/><circle cx="37" cy="27" r="7" fill="#76bfcb"/></g></svg><b></b></div>';
      const sky = stage.firstElementChild;
      sky.lastElementChild.textContent = x ? '×' + String(x).replace('.', ',') : 'Падение';
      sky.firstElementChild.style.transform =
        'translate(' +
        (x ? levels.indexOf(x) * 4 : 0) +
        'px,' +
        (x ? -levels.indexOf(x) * 7 : 22) +
        'px) rotate(' +
        (x ? 0 : 100) +
        'deg)';
      if (!x) sky.style.color = '#ff9975';
    }
    function reels(roll) {
      stage.innerHTML = roll.map((i) => piece('PNRQ'[i], 0)).join('');
    }
    function wheel(n) {
      stage.innerHTML = '<div class="wheel"></div><strong>' + (n === null ? '?' : n) + '</strong>';
      const disc = stage.firstElementChild;
      disc.style.transform = 'rotate(' + (-360 * (n || 0)) / 19 + 'deg)';
    }
    if (mode === 0) wheel(null);
    else if (mode === 1) reels([0, 1, 2]);
    else rocket(1);
    controls();
    spin.onclick = () => {
      if (running) return;
      const pay = bank.stake(bet);
      if (!pay) return;
      running = true;
      controls();
      out.textContent = 'Ставка принята';
      function finish(x, label) {
        if (!pay(x)) return;
        running = false;
        spin.onclick = start;
        controls();
        const net = Math.round(bet * (x - 1));
        out.textContent =
          label + ' · ' + (net === 0 ? 'Ставка вернулась' : (net > 0 ? '+' : '') + net + ' ●');
      }
      if (mode === 2) {
        const r = Math.random();
        let index = 0,
          timer;
        const tick = () => {
          const x = levels[index++];
          if (!survives(r, x)) {
            rocket(0);
            return finish(0, 'Падение до ×' + x);
          }
          rocket(x);
          if (index === levels.length) return finish(x, 'Максимум ×10');
          spin.disabled = false;
          spin.textContent = 'Забрать ' + Math.round(bet * x);
          spin.onclick = () => {
            clearTimeout(timer);
            finish(x, 'Забрано на ×' + x);
          };
          timer = setTimeout(tick, 1500);
        };
        spin.textContent = 'Взлёт…';
        rocket(1);
        timer = setTimeout(tick, 800);
        return;
      }
      spin.textContent = 'Крутим…';
      const n = Math.floor(Math.random() * 19),
        roll = Array.from({ length: 3 }, () => Math.floor(Math.random() * 4));
      if (mode === 0) {
        wheel(n);
        if (!reduce)
          stage.firstElementChild.animate(
            [
              { transform: 'rotate(-1080deg)' },
              { transform: stage.firstElementChild.style.transform },
            ],
            { duration: 950, easing: 'ease-out' },
          );
      } else if (!reduce) {
        const interval = setInterval(
          () => reels(Array.from({ length: 3 }, () => Math.floor(Math.random() * 4))),
          85,
        );
        setTimeout(() => clearInterval(interval), 850);
      }
      setTimeout(
        () => {
          if (mode === 0)
            finish(roulette(n, color), n === 0 ? 'Зеро' : (n % 2 ? 'Красный ' : 'Чёрный ') + n);
          else {
            reels(roll);
            const x = slots(roll);
            finish(x, x === 6 ? 'Тройка ×6' : x ? 'Пара' : 'Без пары');
          }
        },
        reduce ? 100 : 980,
      );
    };
    const start = spin.onclick;
  }
  show();
}
