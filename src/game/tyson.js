import { resolveSecretLoss } from './classes.js';
import { piecesOf, record, side } from './board.js';
import { createBout } from './sparring.js';
import { forecast } from './events.js';

// Проверяем именно две пешки, которыми сделали первые ходы.
export function checkFaceoff(game, action) {
  if (game.round !== 1 || game.duel || game.khan || game.win !== null) return;
  const q = action.to;
  const pawn = !action.ability && game.board[q]?.kind === 'P';
  if (game.color === 1) {
    game.firstPawn = pawn ? q : null;
  } else if (pawn && game.firstPawn === q + 8 && game.board[q + 8]?.kind === 'P') {
    game.bout = createBout([q + 8, q]);
    record(game, 'Дебют Майка Тайсона!', 'event');
  }
}

export function openingMove(game) {
  if (game.round !== 1 || game.duel || game.khan || game.bout || game.win !== null) return;
  // Ярлык в хронике даёт гарантированную комбинацию e4 / e5.
  if (game.color === 0 && !game.log.length)
    return { from: game.setup === 'pawns' ? 44 : 52, to: 36 };
  if (game.color !== 1 || !Number.isInteger(game.firstPawn)) return;
  const to = game.firstPawn - 8;
  if (game.board[to]) return;
  const from = piecesOf(game, 1, 'P').find(
    (i) => i === to - 8 || (i === to - 16 && !game.board[to - 8]),
  );
  if (from !== undefined) return { from, to };
}

export function settleBout(game) {
  const b = game.bout;
  if (!b || b.winner === null) throw new Error('Бой ещё не окончен');
  const w = b.winner;
  if (w !== 2) {
    game.board[b.squares[w]].kind = 'Q';
    game.board[b.squares[1 - w]] = null;
    record(game, side[w] + ' выиграли бой и получили ферзя!', 'event');
  } else record(game, 'Ничья на ринге. Обе пешки остаются.', 'event');
  game.last = b.squares;
  game.bout = null;
  if (resolveSecretLoss(game)) return;
  game.color = 0;
  game.round = 2;
  forecast(game);
}
