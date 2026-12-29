/**
 * Motor completo de Damas (Brasileiras e Clássicas) em TypeScript.
 */

export const VARIANT_BRAZILIAN = 'brazilian' as const;
export const VARIANT_CLASSIC = 'classic' as const;

export const WHITE = 'w' as const;
export const BLACK = 'b' as const;

export type PlayerColor = 'w' | 'b';
export type PieceCode = 'w' | 'W' | 'b' | 'B';
export type Cell = PieceCode | null;
export type Board = Cell[][];
export type Variant = 'brazilian' | 'classic';
export type Coord = [number, number];

export interface Move {
  from: Coord;
  to: Coord;
  steps: Coord[];
  captured: Coord[];
  promotes: boolean;
}

export type EndReason = 'no_pieces' | 'no_moves' | 'twenty_moves' | 'repetition' | 'resign' | null;

export interface GameState {
  board: Board;
  turn: PlayerColor;
  variant: Variant;
  noProgressPlies: number;
  ply: number;
  winner: PlayerColor | 'draw' | null;
  endReason: EndReason;
  positionCounts: Record<string, number>;
  lastMove: Move | null;
}

export function isWhite(piece: Cell): boolean {
  return piece === 'w' || piece === 'W';
}

export function isBlack(piece: Cell): boolean {
  return piece === 'b' || piece === 'B';
}

export function isKing(piece: Cell): boolean {
  return piece === 'W' || piece === 'B';
}

export function getOwner(piece: Cell): PlayerColor | null {
  if (!piece) return null;
  return isWhite(piece) ? WHITE : BLACK;
}

export function getOpponent(player: PlayerColor): PlayerColor {
  return player === WHITE ? BLACK : WHITE;
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isDarkSquare(r: number, c: number): boolean {
  return (r + c) % 2 === 1;
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (!isDarkSquare(r, c)) continue;
      if (r < 3) board[r][c] = 'b';
      else if (r > 4) board[r][c] = 'w';
    }
  }
  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice());
}

export function serializePosition(board: Board, turn: PlayerColor): string {
  let s = turn + ':';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isDarkSquare(r, c)) {
        s += board[r][c] || '.';
      }
    }
  }
  return s;
}

export function createInitialState(
  options: { variant?: Variant; board?: Board; turn?: PlayerColor } = {}
): GameState {
  const variant: Variant =
    options.variant === VARIANT_CLASSIC ? VARIANT_CLASSIC : VARIANT_BRAZILIAN;
  const board = options.board ? cloneBoard(options.board) : createInitialBoard();
  const turn: PlayerColor = options.turn === BLACK ? BLACK : WHITE;
  const state: GameState = {
    board,
    turn,
    variant,
    noProgressPlies: 0,
    ply: 0,
    winner: null,
    endReason: null,
    positionCounts: {},
    lastMove: null,
  };
  const key = serializePosition(state.board, state.turn);
  state.positionCounts[key] = 1;
  return state;
}

export function countPieces(board: Board): {
  w: number;
  b: number;
  wKings: number;
  bKings: number;
} {
  let w = 0;
  let b = 0;
  let wKings = 0;
  let bKings = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (isWhite(p)) {
        w++;
        if (p === 'W') wKings++;
      } else {
        b++;
        if (p === 'B') bKings++;
      }
    }
  }
  return { w, b, wKings, bKings };
}

const ALL_DIRS: Coord[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function getForwardDirs(player: PlayerColor): Coord[] {
  return player === WHITE
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];
}

function promotesAt(r: number, player: PlayerColor): boolean {
  return (player === WHITE && r === 0) || (player === BLACK && r === 7);
}

function promotePiece(piece: PieceCode, player: PlayerColor): PieceCode {
  if (isKing(piece)) return piece;
  return player === WHITE ? 'W' : 'B';
}

function findCapturesFrom(
  board: Board,
  startR: number,
  startC: number,
  piece: PieceCode,
  variant: Variant
): Move[] {
  const player = getOwner(piece) as PlayerColor;
  const king = isKing(piece);
  const results: Move[] = [];

  function dfs(
    r: number,
    c: number,
    currentPiece: PieceCode,
    steps: Coord[],
    captured: Coord[],
    capturedSet: Set<string>
  ) {
    let foundContinuation = false;

    if (variant === VARIANT_CLASSIC) {
      const dirs = isKing(currentPiece) ? ALL_DIRS : getForwardDirs(player);
      for (const [dr, dc] of dirs) {
        const mr = r + dr;
        const mc = c + dc;
        const lr = r + 2 * dr;
        const lc = c + 2 * dc;
        if (!inBounds(lr, lc)) continue;
        const midPiece = board[mr][mc];
        const midKey = `${mr},${mc}`;
        if (
          midPiece &&
          getOwner(midPiece) !== player &&
          !capturedSet.has(midKey) &&
          (board[lr][lc] === null || (lr === startR && lc === startC))
        ) {
          foundContinuation = true;
          const nextCaptured = captured.concat([[mr, mc]]);
          const nextSet = new Set(capturedSet);
          nextSet.add(midKey);
          const nextSteps = steps.concat([[lr, lc]]);

          if (!isKing(currentPiece) && promotesAt(lr, player)) {
            results.push({
              from: [startR, startC],
              to: [lr, lc],
              steps: nextSteps,
              captured: nextCaptured,
              promotes: true,
            });
          } else {
            dfs(lr, lc, currentPiece, nextSteps, nextCaptured, nextSet);
          }
        }
      }
    } else {
      if (isKing(currentPiece)) {
        for (const [dr, dc] of ALL_DIRS) {
          let sr = r + dr;
          let sc = c + dc;
          while (inBounds(sr, sc)) {
            const cell = board[sr][sc];
            if (cell !== null && !(sr === startR && sc === startC)) {
              const midKey = `${sr},${sc}`;
              if (getOwner(cell) !== player && !capturedSet.has(midKey)) {
                let lr = sr + dr;
                let lc = sc + dc;
                while (inBounds(lr, lc)) {
                  const landCell = board[lr][lc];
                  if (landCell !== null && !(lr === startR && lc === startC)) break;
                  foundContinuation = true;
                  const nextCaptured = captured.concat([[sr, sc]]);
                  const nextSet = new Set(capturedSet);
                  nextSet.add(midKey);
                  const nextSteps = steps.concat([[lr, lc]]);
                  dfs(lr, lc, currentPiece, nextSteps, nextCaptured, nextSet);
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
        for (const [dr, dc] of ALL_DIRS) {
          const mr = r + dr;
          const mc = c + dc;
          const lr = r + 2 * dr;
          const lc = c + 2 * dc;
          if (!inBounds(lr, lc)) continue;
          const midPiece = board[mr][mc];
          const midKey = `${mr},${mc}`;
          if (
            midPiece &&
            getOwner(midPiece) !== player &&
            !capturedSet.has(midKey) &&
            (board[lr][lc] === null || (lr === startR && lc === startC))
          ) {
            foundContinuation = true;
            const nextCaptured = captured.concat([[mr, mc]]);
            const nextSet = new Set(capturedSet);
            nextSet.add(midKey);
            const nextSteps = steps.concat([[lr, lc]]);
            dfs(lr, lc, currentPiece, nextSteps, nextCaptured, nextSet);
          }
        }
      }
    }

    if (!foundContinuation && captured.length > 0) {
      const [endR, endC] = steps[steps.length - 1];
      results.push({
        from: [startR, startC],
        to: [endR, endC],
        steps,
        captured,
        promotes: !king && promotesAt(endR, player),
      });
    }
  }

  dfs(startR, startC, piece, [], [], new Set());
  return results;
}

function findSimpleMovesFrom(
  board: Board,
  r: number,
  c: number,
  piece: PieceCode,
  variant: Variant
): Move[] {
  const player = getOwner(piece) as PlayerColor;
  const king = isKing(piece);
  const moves: Move[] = [];

  if (king && variant === VARIANT_BRAZILIAN) {
    for (const [dr, dc] of ALL_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc) && board[nr][nc] === null) {
        moves.push({
          from: [r, c],
          to: [nr, nc],
          steps: [[nr, nc]],
          captured: [],
          promotes: false,
        });
        nr += dr;
        nc += dc;
      }
    }
  } else {
    const dirs = king ? ALL_DIRS : getForwardDirs(player);
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] === null) {
        moves.push({
          from: [r, c],
          to: [nr, nc],
          steps: [[nr, nc]],
          captured: [],
          promotes: !king && promotesAt(nr, player),
        });
      }
    }
  }

  return moves;
}

export function getLegalMoves(state: GameState): Move[] {
  if (state.winner) return [];
  const { board, turn, variant } = state;
  let captures: Move[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || getOwner(piece) !== turn) continue;
      const pieceCaptures = findCapturesFrom(board, r, c, piece, variant);
      if (pieceCaptures.length > 0) {
        captures = captures.concat(pieceCaptures);
      }
    }
  }

  if (captures.length > 0) {
    if (variant === VARIANT_BRAZILIAN) {
      let maxCap = 0;
      for (const m of captures) {
        if (m.captured.length > maxCap) maxCap = m.captured.length;
      }
      return captures.filter((m) => m.captured.length === maxCap);
    }
    return captures;
  }

  let simpleMoves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || getOwner(piece) !== turn) continue;
      const pieceMoves = findSimpleMovesFrom(board, r, c, piece, variant);
      if (pieceMoves.length > 0) {
        simpleMoves = simpleMoves.concat(pieceMoves);
      }
    }
  }
  return simpleMoves;
}

export function applyMove(state: GameState, move: Move): GameState {
  const nextBoard = cloneBoard(state.board);
  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const movingPiece = nextBoard[fr][fc] as PieceCode;
  const player = getOwner(movingPiece) as PlayerColor;

  nextBoard[fr][fc] = null;
  for (const [cr, cc] of move.captured) {
    nextBoard[cr][cc] = null;
  }

  const finalPiece = move.promotes ? promotePiece(movingPiece, player) : movingPiece;
  nextBoard[tr][tc] = finalPiece;

  const isCapture = move.captured.length > 0;
  const isPawnMove = !isKing(movingPiece);
  const noProgressPlies = isCapture || isPawnMove ? 0 : state.noProgressPlies + 1;

  const nextTurn = getOpponent(state.turn);
  const nextPositionCounts = { ...state.positionCounts };
  const posKey = serializePosition(nextBoard, nextTurn);
  nextPositionCounts[posKey] = (nextPositionCounts[posKey] || 0) + 1;

  const nextState: GameState = {
    board: nextBoard,
    turn: nextTurn,
    variant: state.variant,
    noProgressPlies,
    ply: state.ply + 1,
    winner: null,
    endReason: null,
    positionCounts: nextPositionCounts,
    lastMove: move,
  };

  const counts = countPieces(nextBoard);
  if (counts.w === 0) {
    nextState.winner = BLACK;
    nextState.endReason = 'no_pieces';
    return nextState;
  }
  if (counts.b === 0) {
    nextState.winner = WHITE;
    nextState.endReason = 'no_pieces';
    return nextState;
  }

  const nextLegal = getLegalMoves(nextState);
  if (nextLegal.length === 0) {
    nextState.winner = player;
    nextState.endReason = 'no_moves';
    return nextState;
  }

  if (noProgressPlies >= 40) {
    nextState.winner = 'draw';
    nextState.endReason = 'twenty_moves';
    return nextState;
  }

  if (nextPositionCounts[posKey] >= 3) {
    nextState.winner = 'draw';
    nextState.endReason = 'repetition';
    return nextState;
  }

  return nextState;
}

export function formatMoveNotation(move: Move): string {
  const files = 'abcdefgh';
  const sq = ([r, c]: Coord) => `${files[c]}${8 - r}`;
  const sep = move.captured.length > 0 ? '×' : '–';
  return [sq(move.from), ...move.steps.map(sq)].join(sep);
}
