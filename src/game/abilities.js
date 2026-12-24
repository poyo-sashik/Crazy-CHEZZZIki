import { all, col, row, dist, line, ring, piecesOf, free } from './board.js';
import { shuffle } from './random.js';

const weapons = {
  bomb: ['Бабах', 'Уничтожь крест из пяти клеток. Своих тоже.', 'bomb', 'Выбери центр взрыва'],
  flip: [
    'Взятка',
    'Перекрась одну чужую фигуру. Король взяток не берёт.',
    'swap',
    'Выбери чужую фигуру',
  ],
  rock: [
    'Катапульта',
    'Запусти свою фигуру на любое поле. Можно прямо в короля.',
    'fire',
    'Выбери свою фигуру',
  ],
  rise: ['Некромант', 'Призови ферзя на любую пустую клетку.', 'crown', 'Выбери пустое поле'],
  horse: [
    'Конный рейд',
    'Преврати всех в квадрате 3 × 3 в своих коней. Короли в домике.',
    'horse',
    'Выбери центр квадрата',
  ],
  laser: [
    'Орбитальный луч',
    'Выжги целый столбец. Король выживет, если стоит на краю доски.',
    'fire',
    'Выбери столбец',
  ],
  kidnap: [
    'Похищение',
    'Перенеси любую чужую фигуру, даже короля, на пустое поле.',
    'ufo',
    'Выбери чужую фигуру',
  ],
  wall: [
    'Забор из ладей',
    'Заполни свободные клетки выбранного ряда своими ладьями.',
    'clone',
    'Выбери ряд',
  ],
};
function drawAbility(game) {
  if (!game.deck.length) game.deck = shuffle(Object.keys(weapons));
  return game.deck.pop();
}
function areaOfEffect(ability, to) {
  return all.filter((i) =>
    ability === 'bomb'
      ? dist(to, i) <= 1 && line(to, i) && (row(i) === row(to) || col(i) === col(to))
      : ability === 'horse'
        ? dist(to, i) <= 1
        : ability === 'laser'
          ? col(i) === col(to)
          : ability === 'wall'
            ? row(i) === row(to)
            : i === to,
  );
}
function targets(game, ability, from = -1) {
  if (
    game.reply ||
    game.challenge !== undefined ||
    game.bout ||
    game.duel ||
    game.khan ||
    game.cooldown[game.color] ||
    game.win !== null
  )
    return [];
  let board = game.board;
  if (ability === 'rock')
    return from < 0
      ? piecesOf(game, game.color)
      : all.filter((i) => !board[i] || board[i].color !== game.color);
  if (ability === 'kidnap')
    return from < 0 ? (free(game).length ? piecesOf(game, 1 - game.color) : []) : free(game);
  if (ability === 'rise') return free(game);
  if (ability === 'flip')
    return piecesOf(game, 1 - game.color).filter((i) => board[i].kind !== 'K');
  if (ability === 'wall') return all.filter((i) => areaOfEffect(ability, i).some((q) => !board[q]));
  if (ability === 'horse')
    return all.filter((i) =>
      areaOfEffect(ability, i).some((q) => board[q] && board[q].kind !== 'K'),
    );
  return all;
}
function damageZone(game, ability, to) {
  return areaOfEffect(ability, to).filter(
    (q) => !(ability === 'laser' && ring(q) === 0 && game.board[q] && game.board[q].kind === 'K'),
  );
}

export { weapons, drawAbility, areaOfEffect, targets, damageZone };
