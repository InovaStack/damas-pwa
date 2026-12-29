import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHITE,
  BLACK,
  VARIANT_BRAZILIAN,
  VARIANT_CLASSIC,
  createInitialState,
  countPieces,
  getLegalMoves,
  applyMove,
} from '../js/engine.js';
import { chooseBestMove } from '../js/ai.js';

function emptyBoard() {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

test('Tabuleiro inicial tem 12 peças brancas e 12 pretas nas casas escuras', () => {
  const state = createInitialState();
  const counts = countPieces(state.board);
  assert.equal(counts.w, 12);
  assert.equal(counts.b, 12);
  assert.equal(counts.wKings, 0);
  assert.equal(counts.bKings, 0);

  const moves = getLegalMoves(state);
  assert.equal(moves.length, 7); // 7 lances de abertura possíveis para brancas
});

test('Damas Brasileiras: pedra captura para trás e aplica captura obrigatória', () => {
  const board = emptyBoard();
  board[3][2] = 'w';
  board[4][3] = 'b'; // atrás da branca!
  board[2][1] = 'w'; // outra peça que teria lance simples, mas captura é obrigatória

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].from, [3, 2]);
  assert.deepEqual(moves[0].to, [5, 4]);
  assert.deepEqual(moves[0].captured, [[4, 3]]);
});

test('Damas Brasileiras: Lei da Maioria exige capturar o maior número de peças', () => {
  const board = emptyBoard();
  // Peça 1: captura 1 peça
  board[5][0] = 'w';
  board[4][1] = 'b';

  // Peça 2: captura 2 peças em sequência
  board[5][4] = 'w';
  board[4][5] = 'b';
  board[2][5] = 'b';

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].from, [5, 4]);
  assert.deepEqual(moves[0].to, [1, 4]);
  assert.equal(moves[0].captured.length, 2);
});

test('Damas Brasileiras: pedra que passa pela linha de coroação em captura múltipla não vira Dama', () => {
  const board = emptyBoard();
  board[2][1] = 'w';
  board[1][2] = 'b'; // salta para (0,3)
  board[1][4] = 'b'; // continua capturando para trás até (2,5)

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].steps, [
    [0, 3],
    [2, 5],
  ]);
  assert.equal(moves[0].promotes, false);

  const next = applyMove(state, moves[0]);
  assert.equal(next.board[2][5], 'w'); // continua pedra
});

test('Damas Brasileiras: Dama voadora captura à distância e pode parar além da peça', () => {
  const board = emptyBoard();
  board[6][1] = 'W';
  board[4][3] = 'b';
  board[1][6] = 'w'; // peça amiga em (1,6) limita pouso a (3,4) ou (2,5)

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 2);
  const destinations = moves.map((m) => m.to.join(',')).sort();
  assert.deepEqual(destinations, ['2,5', '3,4']);
});

test('Damas Brasileiras: Dama voadora encadeia captura na mesma diagonal', () => {
  const board = emptyBoard();
  board[6][1] = 'W';
  board[4][3] = 'b';
  board[1][6] = 'b';

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 2); // passa por (3,4) ou (2,5) e captura (1,6) -> (0,7)
  assert.ok(moves.every((m) => m.captured.length === 2 && m.to[0] === 0 && m.to[1] === 7));
});

test('Damas Clássicas: pedra não captura para trás e promove ao atingir última linha', () => {
  const board = emptyBoard();
  board[2][1] = 'w';
  board[1][2] = 'b';
  board[3][2] = 'b'; // atrás, não deve poder capturar na clássica

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_CLASSIC });
  const moves = getLegalMoves(state);

  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].to, [0, 3]);
  assert.equal(moves[0].promotes, true);

  const next = applyMove(state, moves[0]);
  assert.equal(next.board[0][3], 'W');
  assert.equal(next.winner, null); // preta (3,2) ainda pode jogar
});

test('IA escolhe lances válidos em todos os níveis de dificuldade', () => {
  const state = createInitialState();
  for (const level of ['easy', 'medium', 'hard']) {
    const move = chooseBestMove(state, level);
    assert.ok(move, `IA (${level}) deve retornar um lance`);
    const legal = getLegalMoves(state);
    const matches = legal.some(
      (m) =>
        m.from[0] === move.from[0] &&
        m.from[1] === move.from[1] &&
        m.to[0] === move.to[0] &&
        m.to[1] === move.to[1]
    );
    assert.ok(matches, `Lance da IA (${level}) deve ser legal`);
  }
});

test('Empate após 40 meios-lances sem captura nem avanço de pedra', () => {
  const board = emptyBoard();
  board[0][1] = 'W';
  board[7][6] = 'B';
  let state = createInitialState({ board, turn: WHITE });
  state.noProgressPlies = 39;

  const moves = getLegalMoves(state);
  const next = applyMove(state, moves[0]);
  assert.equal(next.winner, 'draw');
  assert.equal(next.endReason, 'twenty_moves');
});
