import { bank } from '../game/economy.js';
import { draft, reference } from './draft.js';
import { moveMenu } from './move-menu.js';
import { classes } from '../game/classes.js';
import { events } from '../game/events.js';
import { weapons } from '../game/abilities.js';
import { ending } from './khan.js';
import { side } from '../game/board.js';
import { piece, pic } from './art.js';
import { $, overlay, sheet } from './dom.js';

export function createDialogs({ ui, clearDrag, start, play, render }) {
  function heading(label) {
    return (
      '<div class="bar"><h1 id="heading">' +
      label +
      '</h1><button id="close" aria-label="Закрыть">×</button></div>'
    );
  }
  let back;
  function panel(h, locked = false) {
    back = null;
    ui.modalLocked = locked;
    sheet.className = '';
    ui.ring?.pause();
    clearDrag();
    sheet.innerHTML = h;
    overlay.hidden = false;
    $('app').setAttribute('aria-hidden', 'true');
    if ($('close')) $('close').onclick = closePanel;
    sheet.scrollTop = 0;
    ($('close') || sheet.querySelector('button'))?.focus({ preventScroll: true });
  }
  function closePanel() {
    if (back) return back();
    if (ui.modalLocked) return;
    overlay.hidden = true;
    $('app').removeAttribute('aria-hidden');
  }
  overlay.onclick = (e) => {
    if (e.target === overlay) closePanel();
  };
  function rules(returnTo) {
    panel(
      heading('Справочник') +
        '<details open><summary>Классы и контрприёмы</summary>' +
        reference() +
        '</details><details><summary>Доска, события и финальная дуэль</summary>' +
        '<p><b>1. Разгроми армию.</b> Нажми на свою фигуру, затем на клетку с точкой или обведённого врага. Можно тянуть мышкой или нажать «Выбрать ход» и выбрать фигуру и клетку кнопками. Шаха и рокировки нет. Короля разрешено съесть! Обычно взятие короля начинает дуэль. Только у Петра I и Троянского коня есть двойник ★. При его взятии настоящий король один раз раскрывается на месте тайной фигуры. У Масочника своя ловушка с ответным взятием.</p>' +
        '<p><b>2. Пешки озверели.</b> Идут на одну или две свободные клетки вперёд, бьют наискосок даже назад. На дальнем краю становятся ферзями. У Чингисхана, Троянского коня и Восьми коней конь прыгает на любую пустую клетку или бьёт любого врага. В погоне ходят только короли. Приёмы и дебюты находятся в панели «Вместо хода».</p>' +
        '<p><b>3. После хода чёрных</b> срабатывает жёлтая карточка. Штриховка показывает зону события. В 3-м и 6-м раундах срабатывает ещё и секретное событие. Способность заменяет ход. Новая будет готова через два твоих хода. Отмена выбора — Esc.</p>' +
        '<p><b>4. Дуэль.</b> Когда хотя бы один король погибнет без замены или закончится 9-й раунд, на поле останутся два короля. Каждый получит 2 жизни. Более дорогая уцелевшая армия даёт ещё одну. Король стоит 70, ферзь 9, ладья 5, конь 4, слон 3, пешка 2.</p>' +
        '<p><b>5. Добей соперника.</b> Прыгай на 1–2 клетки в любом направлении или стреляй по прямой и диагонали. Попадание отнимает жизнь и отбрасывает цель. Каждые два раунда сгорает край поля, пока не останется 2 × 2. Кто в огне, теряет жизнь. Выживший победил!</p>' +
        '</details><details><summary>Майк Тайсон · Спарринг</summary>' +
        '<p><b>Дебют Майка Тайсона.</b> Первыми ходами поставьте пешки вплотную друг напротив друга на одной вертикали. Белыми сыграй e4, и бот ответит e5. Остальные фигуры соберутся вокруг. Бой заменяет первое событие.</p>' +
        '<p><b>Белые</b> — A и D для движения, S для блока. F, G, H — джеб, кик и бросок. <b>Чёрные</b> — ←, → и ↓, приёмы на J, K, L. Работает и в русской раскладке. Пробел запускает бой и ставит на паузу.</p>' +
        '<p>Жёлтая полоска показывает запас сил. Кик достаёт издалека, бросок вблизи пробивает блок. Выиграй нокаутом или сохрани больше здоровья за 30 секунд. Победитель станет ферзём, а проигравший покинет доску. При ничьей обе пешки остаются. Второй раунд начинают белые.</p>' +
        '</details><details><summary>Чингисхан · Погоня</summary>' +
        '<p><b>Дебют Чингисхана.</b> В раундах 1–3 в панели «Вместо хода» нажми «Дебют Чингисхана» и выбери свою фигуру, кроме короля. Доступно всем классам. Подтвердив жертву, ты станешь Чингисханом. Она станет первым конём. Партия сразу перейдёт в погоню. Способности, двойники и обычные события отключатся.</p>' +
        '<p>Сначала соперник, затем ты делаете по шагу королём в любую сторону. Можно остаться или вытеснить любую замершую фигуру, кроме короля. Затем все клетки в одном прыжке коня от табуна станут конями. Штриховка показывает ближайшую волну. Накрытые клетки закрыты.</p>' +
        '<p>Под копытами твой король — ты проиграл. Накрыло обоих — проиграл тот, кто вызвал табун. Все 64 коня достаются победителю. Исключение для Масочника описано в разделе классов.</p>' +
        '</details>' +
        [
          [weapons, '8 способностей'],
          [events, '20 событий'],
        ]
          .map(
            ([group, title]) =>
              '<details><summary>' +
              title +
              '</summary>' +
              Object.values(group)
                .map(
                  ([name, text]) =>
                    '<p><b>' +
                    name +
                    '.</b> ' +
                    text.replace(
                      '%s',
                      name === 'Поезд без тормозов' ? 'из прогноза' : 'в указанном направлении',
                    ) +
                    '</p>',
                )
                .join('') +
              '</details>',
          )
          .join('') +
        '<button id="ok" class="btn hot wide">Всё понятно. Почти.</button>',
    );
    back = returnTo;
    sheet.className = 'guide';
    $('ok').onclick = closePanel;
  }
  $('rules').onclick = () => rules();
  function config() {
    draft({ ui, start, panel, rules, closePanel });
  }
  function showMoves() {
    moveMenu({ ui, panel, heading, closePanel, play, render });
  }
  $('reset').onclick = config;
  function entries(n) {
    return (
      ui.game.log
        .slice(0, n)
        .map((x) => '<div class="row"><i class="pip ' + x.type + '"></i>' + x.msg + '</div>')
        .join('') || '<span class="muted">Пока всё тихо. Подозрительно.</span>'
    );
  }
  $('past').onclick = () =>
    panel(
      heading('Хроника партии') +
        '<p class="muted">Сначала последние события</p><div class="history">' +
        entries(ui.game.log.length) +
        '</div>',
    );
  function result() {
    const coins = bank.reward(ui.game);
    panel(
      heading(
        ui.game.win === 2
          ? 'Ничья!'
          : ui.vsBot
            ? ui.game.win === 0
              ? 'Ты победил!'
              : 'Бот победил!'
            : side[ui.game.win] + ' победили!',
      ) +
        '<div style="width:82px;margin:12px auto">' +
        (ui.game.win === 2 ? pic('fire') : piece(ui.game.khan ? 'N' : 'K', ui.game.win)) +
        '</div><p style="text-align:center">' +
        (ui.game.khan && ui.game.reason === 'Погоня завершена.'
          ? ending(ui.game)
          : ui.game.reason ||
            (ui.game.win === 2
              ? 'Ничья. Доску придётся купить новую.'
              : ui.game.win && ui.vsBot
                ? 'Он даже не умеет держать мышку.'
                : 'Кажется, это был почти честный бой.')) +
        '</p><p style="text-align:center"><b>' +
        ui.game.roles.map((k, c) => side[c] + ' · ' + classes[k].name).join('<br>') +
        '</b>' +
        '</p><div class="cash">' +
        (coins ? '+' + coins + ' монет · ' : '') +
        'Баланс ' +
        bank.coins +
        '</div><button id="again" class="btn hot wide">Реванш · выбрать класс</button>',
    );
    $('again').onclick = config;
  }
  return { config, entries, result, closePanel, showMoves };
}
