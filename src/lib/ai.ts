import {
  BLACK,
  VARIANT_CLASSIC,
  WHITE,
  getLegalMoves,
  getOpponent,
  type GameState,
  type Move,
  type PlayerColor,
} from './engine.ts';

export type Difficulty = 'easy' | 'medium' | 'hard';

interface DifficultyConfig {
  maxDepth: number;
  maxQDepth: number;
  timeMs: number;
  randomness: number;
  tacticalEval: boolean;
  useAspiration: boolean;
}

const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: {
    maxDepth: 2,
    maxQDepth: 0,
    timeMs: 65,
    randomness: 65,
    tacticalEval: false,
    useAspiration: false,
  },
  medium: {
    maxDepth: 5,
    maxQDepth: 3,
    timeMs: 220,
    randomness: 14,
    tacticalEval: true,
    useAspiration: false,
  },
  hard: {
    maxDepth: 10,
    maxQDepth: 6,
    timeMs: 550,
    randomness: 0,
    tacticalEval: true,
    useAspiration: true,
  },
};

const EMPTY = 0;
const W_PAWN = 1;
const W_KING = 2;
const B_PAWN = -1;
const B_KING = -2;

const WIN_SCORE = 100000;
const MATE_THRESHOLD = 90000;
const INF = 1000000;

const ALL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const WHITE_FORWARD_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
];
const BLACK_FORWARD_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [1, 1],
];

// Índices das 32 casas escuras (onde (r + c) % 2 === 1)
const DARK_SQUARES: number[] = [];
for (let r = 0; r < 8; r++) {
  for (let c = 0; c < 8; c++) {
    if ((r + c) % 2 === 1) {
      DARK_SQUARES.push(r * 8 + c);
    }
  }
}

// Bônus por avanço indexado por advRow (0 = base, 6 = a 1 casa de coroar)
const PAWN_ADVANCE_BONUS = [0, 3, 6, 10, 14, 20, 28, 0];

// Bônus posicional de centro (aplicado apenas às casas escuras)
const CENTER_BONUS = new Int8Array(64);
for (const sq of DARK_SQUARES) {
  const r = sq >> 3;
  const c = sq & 7;
  if (r >= 3 && r <= 4 && c >= 2 && c <= 5) {
    CENTER_BONUS[sq] = 16;
  } else if (r >= 2 && r <= 5 && c >= 1 && c <= 6) {
    CENTER_BONUS[sq] = 9;
  } else if (r >= 1 && r <= 6 && c >= 1 && c <= 6) {
    CENTER_BONUS[sq] = 3;
  }
}

// Chaves Zobrist determinísticas (64 bits divididos em Lo/Hi 32-bit)
const ZOBRIST_LO = new Uint32Array(64 * 4);
const ZOBRIST_HI = new Uint32Array(64 * 4);
let TURN_Z_LO = 0;
let TURN_Z_HI = 0;

(function initZobrist() {
  let seed = 0x9e3779b9;
  const nextRand32 = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  for (let i = 0; i < 64 * 4; i++) {
    ZOBRIST_LO[i] = nextRand32();
    ZOBRIST_HI[i] = nextRand32();
  }
  TURN_Z_LO = nextRand32();
  TURN_Z_HI = nextRand32();
})();

function pieceToZIdx(p: number): number {
  if (p === W_PAWN) return 0;
  if (p === W_KING) return 1;
  if (p === B_PAWN) return 2;
  return 3;
}

function makeHash53(lo: number, hi: number): number {
  return ((hi >>> 0) & 0x1fffff) * 4294967296 + (lo >>> 0);
}

// Tabela de Transposição fixa (65.536 entradas) com geração para reset O(1)
const TT_SIZE = 1 << 16;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

const ttKeyLo = new Uint32Array(TT_SIZE);
const ttKeyHi = new Uint32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE);
const ttMoveSig = new Uint32Array(TT_SIZE);
const ttGenArr = new Uint8Array(TT_SIZE);
let currentTTGen = 0;

function nextTTGeneration(): number {
  currentTTGen = (currentTTGen + 1) & 0xff;
  if (currentTTGen === 0) {
    ttGenArr.fill(0);
    currentTTGen = 1;
  }
  return currentTTGen;
}

interface SearchMove {
  from: number;
  to: number;
  caps: number[];
  promotes: boolean;
  sig: number;
}

function computeMoveSig(from: number, to: number, capLen: number, promotes: boolean): number {
  return (from | (to << 6) | (capLen << 12) | (promotes ? 1 << 17 : 0)) >>> 0;
}

function gameStateToFastBoard(state: GameState): Int8Array {
  const board = new Int8Array(64);
  for (const sq of DARK_SQUARES) {
    const cell = state.board[sq >> 3][sq & 7];
    if (cell === 'w') board[sq] = W_PAWN;
    else if (cell === 'W') board[sq] = W_KING;
    else if (cell === 'b') board[sq] = B_PAWN;
    else if (cell === 'B') board[sq] = B_KING;
  }
  return board;
}

function computeBoardHash(board: Int8Array, turn: number): [number, number] {
  let lo = turn === -1 ? TURN_Z_LO : 0;
  let hi = turn === -1 ? TURN_Z_HI : 0;
  for (const sq of DARK_SQUARES) {
    const p = board[sq];
    if (p !== EMPTY) {
      const idx = (sq << 2) + pieceToZIdx(p);
      lo = (lo ^ ZOBRIST_LO[idx]) >>> 0;
      hi = (hi ^ ZOBRIST_HI[idx]) >>> 0;
    }
  }
  return [lo, hi];
}

function hashSerializedKey(posKey: string): number {
  // Formato de engine.ts: `${turn}:${32 chars}`
  const isBlackTurn = posKey.charCodeAt(0) === 98; // 'b'
  let lo = isBlackTurn ? TURN_Z_LO : 0;
  let hi = isBlackTurn ? TURN_Z_HI : 0;
  for (let i = 0; i < 32; i++) {
    const ch = posKey.charCodeAt(2 + i);
    if (ch === 46) continue; // '.'
    const sq = DARK_SQUARES[i];
    let zIdx = 0;
    if (ch === 119) zIdx = 0; // 'w'
    else if (ch === 87) zIdx = 1; // 'W'
    else if (ch === 98) zIdx = 2; // 'b'
    else if (ch === 66) zIdx = 3; // 'B'
    else continue;
    const idx = (sq << 2) + zIdx;
    lo = (lo ^ ZOBRIST_LO[idx]) >>> 0;
    hi = (hi ^ ZOBRIST_HI[idx]) >>> 0;
  }
  return makeHash53(lo, hi);
}

// Estado scratch reutilizado na geração de capturas para evitar alocações
const visitedCap = new Uint8Array(64);
const capStack: number[] = [];

function generateFastMoves(
  board: Int8Array,
  turn: number,
  isClassic: boolean,
  capturesOnly = false
): SearchMove[] {
  const captures: SearchMove[] = [];
  let maxCap = 0;

  for (let i = 0; i < DARK_SQUARES.length; i++) {
    const startSq = DARK_SQUARES[i];
    const piece = board[startSq];
    if (piece === EMPTY || (turn > 0 ? piece < 0 : piece > 0)) continue;

    const king = piece === W_KING || piece === B_KING;
    const startR = startSq >> 3;
    const startC = startSq & 7;

    // Esvazia temporariamente a casa inicial para permitir retorno em capturas cíclicas
    board[startSq] = EMPTY;
    capStack.length = 0;

    const dfs = (r: number, c: number) => {
      let foundContinuation = false;

      if (isClassic) {
        const dirs = king
          ? ALL_DIRS
          : turn > 0
          ? WHITE_FORWARD_DIRS
          : BLACK_FORWARD_DIRS;
        for (let d = 0; d < dirs.length; d++) {
          const dr = dirs[d][0];
          const dc = dirs[d][1];
          const lr = r + 2 * dr;
          const lc = c + 2 * dc;
          if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
          const mr = r + dr;
          const mc = c + dc;
          const midSq = (mr << 3) | mc;
          const midPiece = board[midSq];
          if (
            midPiece !== EMPTY &&
            (turn > 0 ? midPiece < 0 : midPiece > 0) &&
            visitedCap[midSq] === 0 &&
            board[(lr << 3) | lc] === EMPTY
          ) {
            foundContinuation = true;
            visitedCap[midSq] = 1;
            capStack.push(midSq);
            const landSq = (lr << 3) | lc;
            const promotes = !king && (turn > 0 ? lr === 0 : lr === 7);
            if (promotes) {
              const caps = capStack.slice();
              captures.push({
                from: startSq,
                to: landSq,
                caps,
                promotes: true,
                sig: computeMoveSig(startSq, landSq, caps.length, true),
              });
            } else {
              dfs(lr, lc);
            }
            capStack.pop();
            visitedCap[midSq] = 0;
          }
        }
      } else if (king) {
        for (let d = 0; d < 4; d++) {
          const dr = ALL_DIRS[d][0];
          const dc = ALL_DIRS[d][1];
          let sr = r + dr;
          let sc = c + dc;
          while (sr >= 0 && sr < 8 && sc >= 0 && sc < 8) {
            const scanSq = (sr << 3) | sc;
            const cell = board[scanSq];
            if (cell !== EMPTY) {
              if ((turn > 0 ? cell < 0 : cell > 0) && visitedCap[scanSq] === 0) {
                let lr = sr + dr;
                let lc = sc + dc;
                while (lr >= 0 && lr < 8 && lc >= 0 && lc < 8) {
                  const landSq = (lr << 3) | lc;
                  if (board[landSq] !== EMPTY) break;
                  foundContinuation = true;
                  visitedCap[scanSq] = 1;
                  capStack.push(scanSq);
                  dfs(lr, lc);
                  capStack.pop();
                  visitedCap[scanSq] = 0;
                  lr += dr;
                  lc += dc;
                }
              }
              break;
            }
            sr += dr;
            sc += dc;
          }
        }
      } else {
        for (let d = 0; d < 4; d++) {
          const dr = ALL_DIRS[d][0];
          const dc = ALL_DIRS[d][1];
          const lr = r + 2 * dr;
          const lc = c + 2 * dc;
          if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
          const mr = r + dr;
          const mc = c + dc;
          const midSq = (mr << 3) | mc;
          const midPiece = board[midSq];
          if (
            midPiece !== EMPTY &&
            (turn > 0 ? midPiece < 0 : midPiece > 0) &&
            visitedCap[midSq] === 0 &&
            board[(lr << 3) | lc] === EMPTY
          ) {
            foundContinuation = true;
            visitedCap[midSq] = 1;
            capStack.push(midSq);
            dfs(lr, lc);
            capStack.pop();
            visitedCap[midSq] = 0;
          }
        }
      }

      if (!foundContinuation && capStack.length > 0) {
        const endSq = (r << 3) | c;
        const promotes = !king && (turn > 0 ? r === 0 : r === 7);
        const caps = capStack.slice();
        if (caps.length > maxCap) maxCap = caps.length;
        captures.push({
          from: startSq,
          to: endSq,
          caps,
          promotes,
          sig: computeMoveSig(startSq, endSq, caps.length, promotes),
        });
      }
    };

    dfs(startR, startC);
    board[startSq] = piece;
  }

  if (captures.length > 0) {
    if (!isClassic) {
      return captures.filter((m) => m.caps.length === maxCap);
    }
    return captures;
  }

  if (capturesOnly) return [];

  const simpleMoves: SearchMove[] = [];
  for (let i = 0; i < DARK_SQUARES.length; i++) {
    const sq = DARK_SQUARES[i];
    const piece = board[sq];
    if (piece === EMPTY || (turn > 0 ? piece < 0 : piece > 0)) continue;

    const r = sq >> 3;
    const c = sq & 7;
    const king = piece === W_KING || piece === B_KING;

    if (king && !isClassic) {
      for (let d = 0; d < 4; d++) {
        const dr = ALL_DIRS[d][0];
        const dc = ALL_DIRS[d][1];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const nSq = (nr << 3) | nc;
          if (board[nSq] !== EMPTY) break;
          simpleMoves.push({
            from: sq,
            to: nSq,
            caps: [],
            promotes: false,
            sig: computeMoveSig(sq, nSq, 0, false),
          });
          nr += dr;
          nc += dc;
        }
      }
    } else {
      const dirs = king
        ? ALL_DIRS
        : turn > 0
        ? WHITE_FORWARD_DIRS
        : BLACK_FORWARD_DIRS;
      for (let d = 0; d < dirs.length; d++) {
        const nr = r + dirs[d][0];
        const nc = c + dirs[d][1];
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const nSq = (nr << 3) | nc;
        if (board[nSq] !== EMPTY) continue;
        const promotes = !king && (turn > 0 ? nr === 0 : nr === 7);
        simpleMoves.push({
          from: sq,
          to: nSq,
          caps: [],
          promotes,
          sig: computeMoveSig(sq, nSq, 0, promotes),
        });
      }
    }
  }

  return simpleMoves;
}

function evaluateBoard(
  board: Int8Array,
  turn: number,
  isClassic: boolean,
  noProgressPlies: number,
  tacticalEval: boolean
): number {
  const kingVal = isClassic ? 245 : 350;
  let scoreWhite = 0;
  let scoreBlack = 0;
  let wCount = 0;
  let bCount = 0;
  let wPawns = 0;
  let bPawns = 0;
  let wKings = 0;
  let bKings = 0;

  // Contadores leves para caça no final
  const wKingSqs: number[] = [];
  const bKingSqs: number[] = [];
  const wPieceSqs: number[] = [];
  const bPieceSqs: number[] = [];

  for (let i = 0; i < DARK_SQUARES.length; i++) {
    const sq = DARK_SQUARES[i];
    const p = board[sq];
    if (p === EMPTY) continue;
    if (p > 0) {
      wCount++;
      if (p === W_PAWN) wPawns++;
      else {
        wKings++;
        wKingSqs.push(sq);
      }
      wPieceSqs.push(sq);
    } else {
      bCount++;
      if (p === B_PAWN) bPawns++;
      else {
        bKings++;
        bKingSqs.push(sq);
      }
      bPieceSqs.push(sq);
    }
  }

  if (wCount === 0) return turn === 1 ? -WIN_SCORE : WIN_SCORE;
  if (bCount === 0) return turn === -1 ? -WIN_SCORE : WIN_SCORE;

  for (let i = 0; i < DARK_SQUARES.length; i++) {
    const sq = DARK_SQUARES[i];
    const p = board[sq];
    if (p === EMPTY) continue;

    const r = sq >> 3;
    const c = sq & 7;
    const isW = p > 0;
    const king = p === W_KING || p === B_KING;

    let val = king ? kingVal : 100;
    val += CENTER_BONUS[sq];

    if (!king) {
      const advRow = isW ? 7 - r : r;
      val += PAWN_ADVANCE_BONUS[advRow];

      // Defesa de borda lateral (não pode ser capturada de lado)
      if (c === 0 || c === 7) val += 5;

      if (tacticalEval) {
        // Guarda da linha de base enquanto adversário ainda tem pedras para coroar
        const enemyPawns = isW ? bPawns : wPawns;
        if (advRow === 0 && enemyPawns >= 2) {
          const isCentralGuard = isW ? c === 2 || c === 4 : c === 3 || c === 5;
          val += isCentralGuard ? 14 : 8;
        }

        // Ameaça imediata de coroação na próxima casa
        if (advRow === 6) {
          const promoR = isW ? 0 : 7;
          if (
            (c > 0 && board[(promoR << 3) | (c - 1)] === EMPTY) ||
            (c < 7 && board[(promoR << 3) | (c + 1)] === EMPTY)
          ) {
            val += 18;
          }
        }

        // Estrutura / suporte diagonal traseiro (falange)
        const backR = isW ? r + 1 : r - 1;
        if (backR >= 0 && backR < 8) {
          if (c > 0) {
            const bl = board[(backR << 3) | (c - 1)];
            if (bl !== EMPTY && (isW ? bl > 0 : bl < 0)) val += 7;
          }
          if (c < 7) {
            const br = board[(backR << 3) | (c + 1)];
            if (br !== EMPTY && (isW ? br > 0 : br < 0)) val += 7;
          }
        }
      }
    } else {
      // Diagonal principal (a1-h8: r + c === 7) e diagonais duplas (|r - c| === 1)
      if (r + c === 7) val += isClassic ? 8 : 18;
      else if (Math.abs(r - c) === 1) val += isClassic ? 4 : 10;

      // Mobilidade da Dama Voadora (evita dama presa em canto)
      if (tacticalEval && !isClassic) {
        let reach = 0;
        for (let d = 0; d < 4; d++) {
          const nr = r + ALL_DIRS[d][0];
          const nc = c + ALL_DIRS[d][1];
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[(nr << 3) | nc] === EMPTY) {
            reach += 3;
            const nr2 = nr + ALL_DIRS[d][0];
            const nc2 = nc + ALL_DIRS[d][1];
            if (nr2 >= 0 && nr2 < 8 && nc2 >= 0 && nc2 < 8 && board[(nr2 << 3) | nc2] === EMPTY) {
              reach += 2;
            }
          }
        }
        val += reach;
      }
    }

    if (isW) scoreWhite += val;
    else scoreBlack += val;
  }

  const total = wCount + bCount;

  // Incentivo a trocas quando em vantagem no meio/final de jogo
  if (total <= 10 && wCount !== bCount) {
    const diff = wCount - bCount;
    if (diff > 0) scoreWhite += diff * 16;
    else scoreBlack += -diff * 16;
  }

  // Caça em finais com Damas (aproxima Damas vencedoras para evitar empate por repetição)
  if (tacticalEval && total <= 8) {
    const matDiff = wPawns * 100 + wKings * kingVal - (bPawns * 100 + bKings * kingVal);
    if (matDiff >= 90 && wKings > 0) {
      let huntBonus = 0;
      for (let i = 0; i < wKingSqs.length; i++) {
        const kr = wKingSqs[i] >> 3;
        const kc = wKingSqs[i] & 7;
        let minDist = 14;
        for (let j = 0; j < bPieceSqs.length; j++) {
          const er = bPieceSqs[j] >> 3;
          const ec = bPieceSqs[j] & 7;
          const dist = Math.abs(kr - er) + Math.abs(kc - ec);
          if (dist < minDist) minDist = dist;
        }
        huntBonus += (14 - minDist) * 4;
      }
      scoreWhite += huntBonus;
    } else if (matDiff <= -90 && bKings > 0) {
      let huntBonus = 0;
      for (let i = 0; i < bKingSqs.length; i++) {
        const kr = bKingSqs[i] >> 3;
        const kc = bKingSqs[i] & 7;
        let minDist = 14;
        for (let j = 0; j < wPieceSqs.length; j++) {
          const er = wPieceSqs[j] >> 3;
          const ec = wPieceSqs[j] & 7;
          const dist = Math.abs(kr - er) + Math.abs(kc - ec);
          if (dist < minDist) minDist = dist;
        }
        huntBonus += (14 - minDist) * 4;
      }
      scoreBlack += huntBonus;
    }
  }

  let finalScore = scoreWhite - scoreBlack;

  // Desestimula enrolação quando se aproxima da regra dos 20 lances em vantagem
  if (tacticalEval && noProgressPlies >= 20 && Math.abs(finalScore) > 80) {
    const scale = (44 - Math.min(39, noProgressPlies)) / 24;
    finalScore = Math.round(finalScore * scale);
  }

  return turn === 1 ? finalScore : -finalScore;
}

export function evaluateState(state: GameState, perspective: PlayerColor): number {
  if (state.winner === perspective) return WIN_SCORE - state.ply;
  if (state.winner === getOpponent(perspective)) return -WIN_SCORE + state.ply;
  if (state.winner === 'draw') return 0;

  const board = gameStateToFastBoard(state);
  const turn = perspective === WHITE ? 1 : -1;
  return evaluateBoard(
    board,
    turn,
    state.variant === VARIANT_CLASSIC,
    state.noProgressPlies,
    true
  );
}

export function chooseBestMove(
  state: GameState,
  difficulty: Difficulty = 'medium'
): Move | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medium;
  const isClassic = state.variant === VARIANT_CLASSIC;
  const rootTurn = state.turn === WHITE ? 1 : -1;
  const board = gameStateToFastBoard(state);
  const [initLo, initHi] = computeBoardHash(board, rootTurn);

  // Converte movimentos legais oficiais para a representação rápida
  const rootMoves: Array<{ engineMove: Move; fast: SearchMove }> = legal.map((mv) => {
    const from = (mv.from[0] << 3) | mv.from[1];
    const to = (mv.to[0] << 3) | mv.to[1];
    const caps = mv.captured.map(([cr, cc]) => (cr << 3) | cc);
    return {
      engineMove: mv,
      fast: {
        from,
        to,
        caps,
        promotes: mv.promotes,
        sig: computeMoveSig(from, to, caps.length, mv.promotes),
      },
    };
  });

  // Mapa de repetições inicializado com o histórico da partida
  const repCounts = new Map<number, number>();
  for (const [k, cnt] of Object.entries(state.positionCounts)) {
    if (cnt > 0) {
      repCounts.set(hashSerializedKey(k), cnt);
    }
  }

  const ttGen = nextTTGeneration();
  const MAX_PLY = 48;
  const killer1 = new Uint32Array(MAX_PLY);
  const killer2 = new Uint32Array(MAX_PLY);
  const history = new Int32Array(64 * 64);

  const startTime = Date.now();
  let timeExpired = false;
  let nodes = 0;

  function scoreMoveForOrder(
    mv: SearchMove,
    ply: number,
    ttSig: number,
    curBoard: Int8Array
  ): number {
    if (ttSig !== 0 && mv.sig === ttSig) return 1_000_000;
    let s = 0;
    if (mv.caps.length > 0) {
      s += 50_000 + mv.caps.length * 4_000;
      for (let i = 0; i < mv.caps.length; i++) {
        const capP = curBoard[mv.caps[i]];
        s += capP === W_KING || capP === B_KING ? 600 : 200;
      }
    }
    if (mv.promotes) s += 15_000;
    if (ply < MAX_PLY) {
      if (mv.sig === killer1[ply]) s += 9_000;
      else if (mv.sig === killer2[ply]) s += 7_000;
    }
    s += history[(mv.from << 6) | mv.to];
    s += CENTER_BONUS[mv.to];
    return s;
  }

  function orderFastMoves(
    moves: SearchMove[],
    ply: number,
    ttSig: number,
    curBoard: Int8Array
  ): void {
    if (moves.length <= 1) return;
    const scores = new Int32Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      scores[i] = scoreMoveForOrder(moves[i], ply, ttSig, curBoard);
    }
    // Insertion sort é mais rápido que Array.sort para listas pequenas (< 25 lances)
    for (let i = 1; i < moves.length; i++) {
      const mv = moves[i];
      const sc = scores[i];
      let j = i - 1;
      while (j >= 0 && scores[j] < sc) {
        moves[j + 1] = moves[j];
        scores[j + 1] = scores[j];
        j--;
      }
      moves[j + 1] = mv;
      scores[j + 1] = sc;
    }
  }

  function applyFastMove(
    mv: SearchMove,
    turn: number,
    hashLo: number,
    hashHi: number,
    savedCaps: number[]
  ): {
    movedPiece: number;
    nextLo: number;
    nextHi: number;
    isPawnOrCap: boolean;
  } {
    const movedPiece = board[mv.from];
    const finalPiece = mv.promotes ? (turn > 0 ? W_KING : B_KING) : movedPiece;

    let lo = (hashLo ^ TURN_Z_LO) >>> 0;
    let hi = (hashHi ^ TURN_Z_HI) >>> 0;

    // Remove peça da origem
    const fromIdx = (mv.from << 2) + pieceToZIdx(movedPiece);
    lo = (lo ^ ZOBRIST_LO[fromIdx]) >>> 0;
    hi = (hi ^ ZOBRIST_HI[fromIdx]) >>> 0;
    board[mv.from] = EMPTY;

    // Remove peças capturadas
    savedCaps.length = mv.caps.length;
    for (let i = 0; i < mv.caps.length; i++) {
      const cSq = mv.caps[i];
      const capPiece = board[cSq];
      savedCaps[i] = capPiece;
      const capIdx = (cSq << 2) + pieceToZIdx(capPiece);
      lo = (lo ^ ZOBRIST_LO[capIdx]) >>> 0;
      hi = (hi ^ ZOBRIST_HI[capIdx]) >>> 0;
      board[cSq] = EMPTY;
    }

    // Coloca peça no destino
    const toIdx = (mv.to << 2) + pieceToZIdx(finalPiece);
    lo = (lo ^ ZOBRIST_LO[toIdx]) >>> 0;
    hi = (hi ^ ZOBRIST_HI[toIdx]) >>> 0;
    board[mv.to] = finalPiece;

    const isPawnOrCap =
      mv.caps.length > 0 || movedPiece === W_PAWN || movedPiece === B_PAWN;

    return { movedPiece, nextLo: lo, nextHi: hi, isPawnOrCap };
  }

  function undoFastMove(mv: SearchMove, movedPiece: number, savedCaps: number[]): void {
    board[mv.to] = EMPTY;
    for (let i = 0; i < mv.caps.length; i++) {
      board[mv.caps[i]] = savedCaps[i];
    }
    board[mv.from] = movedPiece;
  }

  function negamax(
    depth: number,
    qDepth: number,
    ply: number,
    alpha: number,
    beta: number,
    turn: number,
    noProgressPlies: number,
    hashLo: number,
    hashHi: number
  ): number {
    if (timeExpired) return 0;
    if ((nodes++ & 255) === 0 && Date.now() - startTime >= cfg.timeMs) {
      timeExpired = true;
      return 0;
    }

    const alphaOrig = alpha;
    const slot = (hashLo >>> 0) & TT_MASK;
    let ttSig = 0;

    if (
      ttGenArr[slot] === ttGen &&
      ttKeyLo[slot] === (hashLo >>> 0) &&
      ttKeyHi[slot] === (hashHi >>> 0)
    ) {
      ttSig = ttMoveSig[slot];
      if (ttDepth[slot] >= depth && ply > 0) {
        let cached = ttScore[slot];
        if (cached > MATE_THRESHOLD) cached -= ply;
        else if (cached < -MATE_THRESHOLD) cached += ply;

        const flag = ttFlag[slot];
        if (flag === TT_EXACT) return cached;
        if (flag === TT_LOWER && cached > alpha) alpha = cached;
        else if (flag === TT_UPPER && cached < beta) beta = cached;
        if (alpha >= beta) return cached;
      }
    }

    const moves = generateFastMoves(board, turn, isClassic, false);
    if (moves.length === 0) {
      return -(WIN_SCORE - ply);
    }

    const hasCapture = moves[0].caps.length > 0;
    if (depth <= 0) {
      if (hasCapture && qDepth < cfg.maxQDepth) {
        // Continua buscando apenas lances de captura forçada até maxQDepth
      } else {
        return evaluateBoard(board, turn, isClassic, noProgressPlies, cfg.tacticalEval);
      }
    }

    orderFastMoves(moves, ply, ttSig, board);

    let bestScore = -INF;
    let bestSig = moves[0].sig;
    const savedCaps: number[] = [];

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const { movedPiece, nextLo, nextHi, isPawnOrCap } = applyFastMove(
        mv,
        turn,
        hashLo,
        hashHi,
        savedCaps
      );

      const nextNoProgress = isPawnOrCap ? 0 : noProgressPlies + 1;
      const nextHash53 = makeHash53(nextLo, nextHi);
      const prevRep = repCounts.get(nextHash53) || 0;
      const nextRep = prevRep + 1;

      let childScore: number;
      if (nextNoProgress >= 40 || nextRep >= 3) {
        childScore = 0;
      } else {
        repCounts.set(nextHash53, nextRep);
        const nextDepth = depth > 0 ? depth - 1 : 0;
        const nextQDepth = depth > 0 ? qDepth : qDepth + 1;
        childScore = -negamax(
          nextDepth,
          nextQDepth,
          ply + 1,
          -beta,
          -alpha,
          -turn,
          nextNoProgress,
          nextLo,
          nextHi
        );
        if (prevRep === 0) repCounts.delete(nextHash53);
        else repCounts.set(nextHash53, prevRep);
      }

      undoFastMove(mv, movedPiece, savedCaps);
      if (timeExpired) return bestScore > -INF ? bestScore : 0;

      if (childScore > bestScore) {
        bestScore = childScore;
        bestSig = mv.sig;
      }
      if (childScore > alpha) {
        alpha = childScore;
        if (alpha >= beta) {
          if (mv.caps.length === 0 && ply < MAX_PLY) {
            if (killer1[ply] !== mv.sig) {
              killer2[ply] = killer1[ply];
              killer1[ply] = mv.sig;
            }
            const hIdx = (mv.from << 6) | mv.to;
            history[hIdx] += Math.max(1, depth) * Math.max(1, depth);
          }
          break;
        }
      }
    }

    // Armazena resultado na TT
    const storeDepth = depth > 0 ? depth : 0;
    if (
      ttGenArr[slot] !== ttGen ||
      ttKeyLo[slot] !== (hashLo >>> 0) ||
      ttKeyHi[slot] !== (hashHi >>> 0) ||
      storeDepth >= ttDepth[slot]
    ) {
      ttGenArr[slot] = ttGen;
      ttKeyLo[slot] = hashLo >>> 0;
      ttKeyHi[slot] = hashHi >>> 0;
      ttDepth[slot] = storeDepth;
      ttMoveSig[slot] = bestSig;
      let stored = bestScore;
      if (stored > MATE_THRESHOLD) stored += ply;
      else if (stored < -MATE_THRESHOLD) stored -= ply;
      ttScore[slot] = stored;
      ttFlag[slot] =
        bestScore <= alphaOrig ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;
    }

    return bestScore;
  }

  // Ordenação inicial na raiz
  let orderedRoot = rootMoves.slice().sort(
    (a, b) => scoreMoveForOrder(b.fast, 0, 0, board) - scoreMoveForOrder(a.fast, 0, 0, board)
  );

  let bestMove = orderedRoot[0].engineMove;
  let bestScores = new Map<Move, number>();
  let prevIterScore = 0;

  for (let depth = 1; depth <= cfg.maxDepth; depth++) {
    let iterBestMove = orderedRoot[0].engineMove;
    let iterBestScore = -INF;
    const iterScores = new Map<Move, number>();
    const savedCaps: number[] = [];

    let alpha = -INF;
    let beta = INF;
    const useAsp = cfg.useAspiration && depth >= 4 && Math.abs(prevIterScore) < MATE_THRESHOLD;
    if (useAsp) {
      alpha = prevIterScore - 55;
      beta = prevIterScore + 55;
    }

    const searchRootAtBounds = (initAlpha: number, initBeta: number): boolean => {
      let curAlpha = initAlpha;
      let curBestScore = -INF;
      let curBestMove = orderedRoot[0].engineMove;
      iterScores.clear();

      for (let i = 0; i < orderedRoot.length; i++) {
        const item = orderedRoot[i];
        const mv = item.fast;
        const { movedPiece, nextLo, nextHi, isPawnOrCap } = applyFastMove(
          mv,
          rootTurn,
          initLo,
          initHi,
          savedCaps
        );

        const nextNoProgress = isPawnOrCap ? 0 : state.noProgressPlies + 1;
        const nextHash53 = makeHash53(nextLo, nextHi);
        const prevRep = repCounts.get(nextHash53) || 0;
        const nextRep = prevRep + 1;

        let val: number;
        if (nextNoProgress >= 40 || nextRep >= 3) {
          val = 0;
        } else {
          repCounts.set(nextHash53, nextRep);
          val = -negamax(
            depth - 1,
            0,
            1,
            -initBeta,
            -curAlpha,
            -rootTurn,
            nextNoProgress,
            nextLo,
            nextHi
          );
          if (prevRep === 0) repCounts.delete(nextHash53);
          else repCounts.set(nextHash53, prevRep);
        }

        undoFastMove(mv, movedPiece, savedCaps);
        if (timeExpired) return false;

        iterScores.set(item.engineMove, val);
        if (val > curBestScore) {
          curBestScore = val;
          curBestMove = item.engineMove;
        }
        if (val > curAlpha) curAlpha = val;
      }

      iterBestScore = curBestScore;
      iterBestMove = curBestMove;
      return true;
    };

    let completed = searchRootAtBounds(alpha, beta);
    if (completed && useAsp && (iterBestScore <= alpha || iterBestScore >= beta)) {
      // Fail-low ou fail-high na janela de aspiração: refaz com janela completa
      completed = searchRootAtBounds(-INF, INF);
    }

    if (!completed || timeExpired) {
      break;
    }

    bestMove = iterBestMove;
    bestScores = new Map(iterScores);
    prevIterScore = iterBestScore;

    // Reordena a raiz com os scores desta iteração para acelerar a próxima profundidade
    orderedRoot = orderedRoot
      .slice()
      .sort((a, b) => (bestScores.get(b.engineMove) ?? -INF) - (bestScores.get(a.engineMove) ?? -INF));

    if (iterBestScore > MATE_THRESHOLD) break;
  }

  // Seleção com variação controlada para Easy / Medium (e desempate sutil na abertura no Hard)
  const effectiveRandomness =
    difficulty === 'hard' && state.ply < 4 ? 2 : cfg.randomness;

  if (effectiveRandomness > 0 && bestScores.size > 1) {
    let topScore = -INF;
    for (const s of bestScores.values()) {
      if (s > topScore) topScore = s;
    }
    const candidates: Array<{ mv: Move; weight: number }> = [];
    for (const [mv, s] of bestScores.entries()) {
      if (s >= topScore - effectiveRandomness) {
        const weight = Math.max(1, effectiveRandomness + 10 - (topScore - s));
        candidates.push({ mv, weight });
      }
    }
    if (candidates.length > 0) {
      let totalWeight = 0;
      for (const c of candidates) totalWeight += c.weight;
      let pick = Math.random() * totalWeight;
      for (const c of candidates) {
        pick -= c.weight;
        if (pick <= 0) return c.mv;
      }
      return candidates[candidates.length - 1].mv;
    }
  }

  return bestMove;
}
