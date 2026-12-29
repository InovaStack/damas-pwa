import {
  WHITE,
  BLACK,
  isWhite,
  isKing,
  getOwner,
  getOpponent,
  getLegalMoves,
  applyMove,
} from './engine.js';

const DIFFICULTY_CONFIG = {
  easy: { maxDepth: 2, timeMs: 120, randomness: 45 },
  medium: { maxDepth: 4, timeMs: 320, randomness: 10 },
  hard: { maxDepth: 7, timeMs: 700, randomness: 0 },
};

// Pesos posicionais para peças comuns (perspectiva das Brancas; espelha para Pretas)
const PAWN_ADVANCE_BONUS = [0, 26, 20, 14, 10, 6, 3, 0];
const CENTER_BONUS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 4, 4, 4, 4, 4, 4, 0],
  [0, 4, 10, 12, 12, 10, 4, 0],
  [0, 4, 12, 18, 18, 12, 4, 0],
  [0, 4, 12, 18, 18, 12, 4, 0],
  [0, 4, 10, 12, 12, 10, 4, 0],
  [0, 4, 4, 4, 4, 4, 4, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

/**
 * Avalia o tabuleiro do ponto de vista de `perspective`.
 */
export function evaluateState(state, perspective) {
  if (state.winner === perspective) return 100000 - state.ply;
  if (state.winner === getOpponent(perspective)) return -100000 + state.ply;
  if (state.winner === 'draw') return 0;

  const { board } = state;
  let scoreWhite = 0;
  let scoreBlack = 0;
  let whiteCount = 0;
  let blackCount = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const white = isWhite(p);
      const king = isKing(p);

      let val = king ? 340 : 100;
      val += CENTER_BONUS[r][c];

      if (!king) {
        if (white) {
          val += PAWN_ADVANCE_BONUS[r];
          // Defesa da última fila (evita que adversário faça dama fácil)
          if (r === 7) val += 14;
          // Segurança nas bordas
          if (c === 0 || c === 7) val += 4;
        } else {
          val += PAWN_ADVANCE_BONUS[7 - r];
          if (r === 0) val += 14;
          if (c === 0 || c === 7) val += 4;
        }
      } else {
        // Damas nas diagonais principais são mais fortes
        if (r === c || r + c === 7) val += 16;
      }

      if (white) {
        scoreWhite += val;
        whiteCount++;
      } else {
        scoreBlack += val;
        blackCount++;
      }
    }
  }

  // Bônus por vantagem numérica relativa no final de jogo
  const total = whiteCount + blackCount;
  if (total <= 8 && whiteCount !== blackCount) {
    const diff = whiteCount - blackCount;
    if (diff > 0) scoreWhite += diff * 20;
    else scoreBlack += -diff * 20;
  }

  return perspective === WHITE ? scoreWhite - scoreBlack : scoreBlack - scoreWhite;
}

function scoreMoveOrder(move) {
  let s = move.captured.length * 1000;
  if (move.promotes) s += 300;
  // Centro
  const [tr, tc] = move.to;
  s += CENTER_BONUS[tr][tc];
  return s;
}

function orderMoves(moves) {
  if (moves.length <= 1) return moves;
  return moves.slice().sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
}

export function chooseBestMove(state, difficulty = 'medium') {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medium;
  const aiPlayer = state.turn;
  const startTime = Date.now();
  let timeExpired = false;

  const orderedRoot = orderMoves(legal);
  let bestMove = orderedRoot[0];
  let bestScores = new Map();

  function alphabeta(curState, depth, alpha, beta, maximizing) {
    if (timeExpired) return 0;
    if ((Date.now() - startTime) >= cfg.timeMs) {
      timeExpired = true;
      return 0;
    }

    if (curState.winner !== null) {
      return evaluateState(curState, aiPlayer);
    }

    const moves = getLegalMoves(curState);
    if (moves.length === 0) {
      return evaluateState(curState, aiPlayer);
    }

    // Estende busca por 1 ply se houver captura obrigatória na folha (quiescence simples)
    const isForcedCapture = moves[0].captured.length > 0;
    if (depth <= 0) {
      if (isForcedCapture && depth > -2) {
        depth = 1;
      } else {
        return evaluateState(curState, aiPlayer);
      }
    }

    const sorted = orderMoves(moves);

    if (maximizing) {
      let value = -Infinity;
      for (const mv of sorted) {
        const next = applyMove(curState, mv);
        const childVal = alphabeta(next, depth - 1, alpha, beta, false);
        if (timeExpired) return value;
        if (childVal > value) value = childVal;
        if (value > alpha) alpha = value;
        if (alpha >= beta) break;
      }
      return value;
    } else {
      let value = Infinity;
      for (const mv of sorted) {
        const next = applyMove(curState, mv);
        const childVal = alphabeta(next, depth - 1, alpha, beta, true);
        if (timeExpired) return value;
        if (childVal < value) value = childVal;
        if (value < beta) beta = value;
        if (alpha >= beta) break;
      }
      return value;
    }
  }

  // Iterative deepening
  for (let depth = 1; depth <= cfg.maxDepth; depth++) {
    let iterBestMove = orderedRoot[0];
    let iterBestScore = -Infinity;
    const iterScores = new Map();
    let alpha = -Infinity;
    const beta = Infinity;

    for (const mv of orderedRoot) {
      const next = applyMove(state, mv);
      const val = alphabeta(next, depth - 1, alpha, beta, false);
      if (timeExpired) break;
      iterScores.set(mv, val);
      if (val > iterBestScore) {
        iterBestScore = val;
        iterBestMove = mv;
      }
      if (val > alpha) alpha = val;
    }

    if (!timeExpired) {
      bestMove = iterBestMove;
      bestScores = iterScores;
    } else {
      break;
    }

    // Se encontrou vitória forçada, não precisa aprofundar mais
    if (iterBestScore > 90000) break;
  }

  if (cfg.randomness > 0 && bestScores.size > 1) {
    let topScore = -Infinity;
    for (const s of bestScores.values()) {
      if (s > topScore) topScore = s;
    }
    const candidates = [];
    for (const [mv, s] of bestScores.entries()) {
      if (s >= topScore - cfg.randomness) {
        candidates.push(mv);
      }
    }
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  return bestMove;
}
