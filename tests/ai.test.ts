import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLACK,
  VARIANT_BRAZILIAN,
  VARIANT_CLASSIC,
  WHITE,
  applyMove,
  createInitialState,
  getLegalMoves,
  type Board,
  type Cell,
} from '../src/lib/engine.ts';
import { chooseBestMove, evaluateState, type Difficulty } from '../src/lib/ai.ts';

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
}

function isMoveInLegal(move: NonNullable<ReturnType<typeof chooseBestMove>>, legal: ReturnType<typeof getLegalMoves>): boolean {
  return legal.some(
    (m) =>
      m.from[0] === move.from[0] &&
      m.from[1] === move.from[1] &&
      m.to[0] === move.to[0] &&
      m.to[1] === move.to[1] &&
      m.captured.length === move.captured.length &&
      m.promotes === move.promotes
  );
}

test('IA retorna lance legal e rápido nas variantes Brasileira e Clássica', () => {
  for (const variant of [VARIANT_BRAZILIAN, VARIANT_CLASSIC] as const) {
    const state = createInitialState({ variant });
    for (const diff of ['easy', 'medium', 'hard'] as Difficulty[]) {
      const t0 = Date.now();
      const mv = chooseBestMove(state, diff);
      const elapsed = Date.now() - t0;
      assert.ok(mv, `IA (${variant}/${diff}) deve retornar um lance`);
      assert.ok(
        isMoveInLegal(mv, getLegalMoves(state)),
        `Lance da IA (${variant}/${diff}) deve ser legal`
      );
      assert.ok(elapsed < 1200, `IA (${variant}/${diff}) demorou ${elapsed}ms (limite 1200ms)`);
    }
  }
});

test('IA Médio e Difícil evitam cair em golpe de captura dupla em 1 lance', () => {
  const board = emptyBoard();
  // Brancas têm duas opções: avançar (5,2)->(4,3) caindo em captura dupla, ou (5,0)->(4,1) segura
  board[5][2] = 'w';
  board[5][0] = 'w';
  board[6][3] = 'w';
  board[3][4] = 'b';
  board[3][2] = 'b';
  board[2][1] = 'b';
  // Se branca jogar (5,2)->(4,3), preta (3,4) captura (4,3)->(5,2) e depois (6,3)->(7,4)? Não, (5,2) está vazio então não há peça em (6,3) se estiver em (5,2)...
  // Vamos montar um golpe claro: se (5,4)->(4,5), preta (3,6) captura (4,5)->(5,4) e (6,3)->(7,2) coroando!
  const trapBoard = emptyBoard();
  trapBoard[5][4] = 'w';
  trapBoard[6][3] = 'w';
  trapBoard[5][0] = 'w';
  trapBoard[3][6] = 'b';
  trapBoard[1][0] = 'b';

  const state = createInitialState({ board: trapBoard, turn: WHITE, variant: VARIANT_BRAZILIAN });

  for (const diff of ['medium', 'hard'] as const) {
    const mv = chooseBestMove(state, diff);
    assert.ok(mv);
    const walkedIntoTrap = mv.from[0] === 5 && mv.from[1] === 4 && mv.to[0] === 4 && mv.to[1] === 5;
    assert.equal(walkedIntoTrap, false, `IA (${diff}) não deve cair na captura dupla em (4,5)`);
  }
});

test('IA Difícil encontra avanço para coroação e sacrifício tático vencedor', () => {
  const board = emptyBoard();
  // Branca em (2,1) deve avançar para a linha 1 para garantir coroação imediata
  board[2][1] = 'w';
  board[5][6] = 'w';
  board[1][4] = 'b';
  board[2][5] = 'b';

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const mv = chooseBestMove(state, 'hard');
  assert.ok(mv);
  assert.deepEqual(mv.from, [2, 1]);
  assert.equal(mv.to[0], 1);

  // Tática de captura imediata com promoção
  const promoCapBoard = emptyBoard();
  promoCapBoard[2][1] = 'w';
  promoCapBoard[1][2] = 'b';
  promoCapBoard[5][0] = 'w';
  promoCapBoard[4][7] = 'b';
  const promoState = createInitialState({
    board: promoCapBoard,
    turn: WHITE,
    variant: VARIANT_BRAZILIAN,
  });
  const capMv = chooseBestMove(promoState, 'hard');
  assert.ok(capMv);
  assert.deepEqual(capMv.from, [2, 1]);
  assert.deepEqual(capMv.to, [0, 3]);
  assert.equal(capMv.promotes, true);
});

test('Avaliação reconhece vantagem de Dama e posição vencedora', () => {
  const board = emptyBoard();
  board[3][4] = 'W';
  board[6][1] = 'w';
  board[1][2] = 'b';

  const state = createInitialState({ board, turn: WHITE, variant: VARIANT_BRAZILIAN });
  const scoreW = evaluateState(state, WHITE);
  const scoreB = evaluateState(state, BLACK);
  assert.ok(scoreW > 300, `Brancas devem ter vantagem clara, obtido ${scoreW}`);
  assert.ok(scoreB < -300, `Pretas devem estar em desvantagem clara, obtido ${scoreB}`);
});

test('IA Difícil vence ou empata (nunca perde) contra IA Fácil em partidas completas', () => {
  const playMatch = (whiteDiff: Difficulty, blackDiff: Difficulty, variant: 'brazilian' | 'classic') => {
    let state = createInitialState({ variant });
    let safety = 0;
    while (!state.winner && safety < 140) {
      const diff = state.turn === WHITE ? whiteDiff : blackDiff;
      const mv = chooseBestMove(state, diff);
      assert.ok(mv, 'Lance não pode ser nulo antes do fim do jogo');
      assert.ok(isMoveInLegal(mv, getLegalMoves(state)), 'Lance escolhido deve ser legal');
      state = applyMove(state, mv);
      safety++;
    }
    return state.winner;
  };

  const r1 = playMatch('hard', 'easy', VARIANT_BRAZILIAN);
  assert.notEqual(r1, BLACK, 'IA Difícil (Brancas) não deve perder para IA Fácil em Brasileiras');

  const r2 = playMatch('easy', 'hard', VARIANT_BRAZILIAN);
  assert.notEqual(r2, WHITE, 'IA Difícil (Pretas) não deve perder para IA Fácil em Brasileiras');

  const r3 = playMatch('hard', 'easy', VARIANT_CLASSIC);
  assert.notEqual(r3, BLACK, 'IA Difícil (Brancas) não deve perder para IA Fácil em Clássicas');
});
