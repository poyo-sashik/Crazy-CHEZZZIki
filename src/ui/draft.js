import { bank, prices } from '../game/economy.js';
import { arcade } from './arcade.js';
import { classes, startingClasses as keys } from '../game/classes.js';
import { pick } from '../game/random.js';
import { pic, star, svg } from './art.js';
import { $, sheet } from './dom.js';

const swatches = [
  '#bdaaff',
  '#9cccf2',
  '#ff9e86',
  '#8fceb1',
  '#ffc18c',
  '#b3dc89',
  '#f0add5',
  '#ffda50',
];
const seals = {
  general: svg(
    '<path fill="#fffef5" d="M8 33h44q9 0 9 10T51 53H14Q4 53 4 43Z"/><path fill="#73a982" d="M13 33l6-14h20l6 14z"/><path d="M40 23h18v6H42M24 19v-7h10v7"/><g fill="#1c211f"><circle cx="17" cy="43" r="4"/><circle cx="32" cy="43" r="4"/><circle cx="47" cy="43" r="4"/></g>',
  ),
  mask: svg(
    '<path fill="#fffef5" d="M4 13Q18 20 32 17Q46 20 60 13L56 40Q44 54 32 41Q20 54 8 40Z"/><path fill="#1c211f" d="M12 26Q21 23 27 33Q17 37 12 26ZM52 26Q43 23 37 33Q47 37 52 26Z"/>',
  ),
  pushkin: svg(
    '<path fill="#fffef5" d="M14 46C9 21 39 5 57 5L53 20L40 25L50 26Q44 43 14 46Z"/><path d="M5 56L42 19M23 56H56"/>',
  ),
  eight: svg(
    '<path fill="#fffef5" d="M32 5C11 5 8 24 20 30C2 42 13 59 32 59S62 42 44 30C56 24 53 5 32 5Z"/><circle cx="32" cy="19" r="6"/><circle cx="32" cy="43" r="7"/>',
  ),
  trojan: svg(
    '<path fill="#fffef5" d="M10 48L19 36L9 32L13 20L25 16L26 5L39 13Q53 19 50 48ZM12 48H54V54H12Z"/><path d="M22 24h3M35 32l10 10M45 32L35 42"/><circle cx="19" cy="56" r="4" fill="#ffda50"/><circle cx="46" cy="56" r="4" fill="#ffda50"/>',
  ),
};
export const badge = (k) =>
  '<span class="badge" style="background:' +
  swatches[keys.indexOf(k)] +
  '">' +
  (seals[k] || pic(classes[k].icon)) +
  '</span>';
export const info = (k) =>
  '<b>' + classes[k].perk + '</b><br><span class="risk">Риск</span> ' + classes[k].risk;
export function reference() {
  return (
    '<p>Здесь «мат» означает взятие короля. Классовая победа завершает партию сразу, даже если у соперника остался двойник. Любой активный приём заменяет ход.</p>' +
    '<h2>Кто кого контрит</h2><p>Стрелка указывает на проигравшего. Срабатывает при использовании соответствующего приёма.</p>' +
    '<div class="matrix">Троянский конь → Дебют Чингисхана, Восемь коней, «Конный рейд»<br>Дебют Чингисхана → Восемь коней<br>Восемь коней → Пётр I<br>Генералиссимус → Пушкин → Наполеон → Генералиссимус</div>' +
    '<p><b>Дуэль Пушкина.</b> Вызов доступен один раз в любой обычный ход. Отказавшись, соперник сохраняет ход. Когда вызов бросили чёрные, после отказа сначала сработает событие.</p>' +
    '<p><b>Как разоблачить шпиона.</b> В панели «Вместо хода» нажми «Разоблачить шпиона» и укажи свою подозрительную фигуру. Одна попытка за партию. Она погибнет в любом случае. Кони и крайние пешки — маски только на старте. Если передвинешь шпиона обычным ходом, хроника выдаст его прежнюю клетку. Вспомни, куда он перешёл.</p>' +
    '<p>Только Пётр I и Троянский конь начинают с двойником ★. При его взятии тайная фигура становится королём. До раскрытия она сохраняет личность при смене цвета или вида. Если её уничтожит случайное событие, секрет перейдёт к другой фигуре того же войска, если есть кому его принять. Взятия, оружие и поражение на ринге смертельны. В погоне и финальной дуэли остаются только видимые короли.</p>' +
    '<p><b>Масочник.</b> Защити клетку, на которой враг возьмёт короля обычным ходом или катапультой. После подмены разрешено только ответное взятие без оружия. Взрыв может лишить тебя ответа. Гибель двух видимых королей за один ход или событие даёт ничью. Если волна накрыла обоих, Масочник забирает ничью. Две маски делят ничью, пока кто-то не раскроет подмену. Ничья в боксе партию не завершает.</p>' +
    keys
      .map(
        (k) =>
          '<details><summary>' +
          badge(k) +
          classes[k].name +
          '</summary><p>' +
          info(k) +
          '</p></details>',
      )
      .join('')
  );
}
export function draft({ ui, start, panel, rules, closePanel }) {
  let vsBot = ui.vsBot,
    setup = ui.setup,
    bot = ui.botRole || '',
    first = null,
    current = 'random';
  const resolveClass = () => (current === 'random' ? pick(keys.filter(bank.owns)) : current);
  const locked = () => !ui.started || first !== null;
  function handoff(text, next) {
    panel(
      '<div class="pass">' +
        star() +
        '<h1 id="heading">' +
        text +
        '</h1><p>Выбор скрыт. Передай устройство другому игроку.</p><button class="btn hot wide" id="ready">Готово</button></div>',
      true,
    );
    $('ready').onclick = next;
  }
  function show() {
    const second = first !== null;
    panel(
      '<div class="draftTop"><div class="title">' +
        star() +
        '<span class="wordmark">Crazy Che<em>zz</em><small>Безумные шахматы</small></span></div><div class="flex"><button id="book" class="btn">Справочник</button>' +
        (locked() ? '' : '<button id="close" aria-label="Закрыть">×</button>') +
        '</div></div>' +
        '<button id="updateStatus" type="button" title="Проверить обновления"></button>' +
        (!second
          ? '<div class="settings"><div class="choice"><button id="bot">С ботом</button><button id="local">Вдвоём</button></div><div class="choice"><button id="pawns">Шашковые шахматы</button><button id="classic">Классические шахматы</button></div></div>'
          : '') +
        '<div class="purse"><strong id="balance"></strong><button class="btn" id="arcade">Игротека</button></div>' +
        '<h1 id="heading">' +
        (second ? 'Чёрные' : 'Белые') +
        ' · выбери класс</h1><div class="roster">' +
        '<button data-class="random"><span class="badge random">?</span><strong>Случайный класс</strong><span>Узнаешь свой класс в партии.</span></button>' +
        keys
          .map(
            (k) =>
              '<button data-class="' +
              k +
              '">' +
              badge(k) +
              '<strong>' +
              classes[k].name +
              '</strong><span>' +
              (bank.owns(k) ? classes[k].short : '● ' + prices[k] + ' · открыть класс') +
              '</span></button>',
          )
          .join('') +
        '</div>' +
        '<div id="brief" aria-live="polite"></div><div class="draftBottom"><label id="opponent">Класс бота <select id="botRole"><option value="">Случайный</option>' +
        keys.map((k) => '<option value="' + k + '">' + classes[k].name + '</option>').join('') +
        '</select></label><span id="secrecy">Секретный выбор по очереди</span><button id="start" class="btn hot"></button></div>',
      locked(),
    );
    sheet.className = 'draft';
    window.chezzUpdates?.attach();
    $('heading').tabIndex = -1;
    $('heading').focus({ preventScroll: true });
    $('arcade').onclick = () => arcade(panel, show);
    $('book').onclick = () => rules(show);
    const sync = () => {
      if (!second)
        for (const id of ['bot', 'local', 'classic', 'pawns'])
          $(id).classList.toggle('on', id === (vsBot ? 'bot' : 'local') || id === setup);
      $('opponent').hidden = !vsBot;
      $('secrecy').hidden = vsBot;
      $('balance').textContent =
        '● ' + bank.coins + ' монет' + (bank.saved ? '' : ' · без сохранения');
      const buying = current !== 'random' && !bank.owns(current);
      $('start').disabled = buying && bank.coins < prices[current];
      $('start').textContent = buying
        ? $('start').disabled
          ? 'Не хватает ' + (prices[current] - bank.coins)
          : 'Купить за ' + prices[current]
        : vsBot || second
          ? 'Начать партию →'
          : 'Скрыть выбор →';
      for (const el of sheet.querySelectorAll('[data-class]'))
        el.setAttribute('aria-pressed', String(el.dataset.class === current));
      $('brief').innerHTML =
        current === 'random'
          ? 'Случайный выбор из открытых классов. Победа над случайным ботом +30, выбранным +10, вдвоём +10 на общий баланс. Нажми на закрытый класс, чтобы узнать его приём и цену.'
          : info(current);
    };
    for (const el of sheet.querySelectorAll('[data-class]'))
      el.onclick = () => {
        current = el.dataset.class;
        sync();
        $('start').scrollIntoView({ block: 'nearest' });
      };
    if (!second)
      for (const id of ['bot', 'local', 'classic', 'pawns'])
        $(id).onclick = () => {
          if (id === 'bot' || id === 'local') vsBot = id === 'bot';
          else setup = id;
          sync();
        };
    $('botRole').value = bot;
    $('botRole').onchange = (e) => {
      bot = e.target.value;
    };
    $('start').onclick = () => {
      if (current !== 'random' && !bank.owns(current)) {
        if (bank.buy(current)) {
          show();
          $('start').scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (!vsBot && !second) {
        first = resolveClass();
        current = 'random';
        return handoff('Ход выбора у чёрных', show);
      }
      const launch = () => {
        ui.vsBot = vsBot;
        ui.setup = setup;
        ui.botRole = bot;
        ui.started = true;
        ui.modalLocked = false;
        closePanel();
        start(vsBot ? [resolveClass(), bot || pick(keys)] : [first, resolveClass()]);
      };
      if (vsBot) launch();
      else handoff('Первыми ходят белые', launch);
    };
    sync();
  }
  show();
}
