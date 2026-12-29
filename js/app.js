import {
  WHITE,
  BLACK,
  VARIANT_BRAZILIAN,
  VARIANT_CLASSIC,
  createInitialState,
  countPieces,
  getLegalMoves,
  applyMove,
  getOwner,
  isWhite,
  isKing,
  isDarkSquare,
  formatMoveNotation,
} from './engine.js';
import { chooseBestMove } from './ai.js';
import { sound } from './sound.js';

const STORAGE_KEY = 'damas_pwa_state_v1';
const SETTINGS_KEY = 'damas_pwa_settings_v1';

const THEMES = ['wood', 'emerald', 'midnight'];
const THEME_META_COLORS = {
  wood: '#12100e',
  emerald: '#0c1713',
  midnight: '#07090f',
};

const DEFAULT_SETTINGS = {
  mode: 'ai', // 'ai' | 'pvp'
  difficulty: 'medium', // 'easy' | 'medium' | 'hard'
  humanColor: WHITE, // 'w' | 'b'
  variant: VARIANT_BRAZILIAN,
  theme: 'wood',
  sound: true,
  haptics: true,
  coords: true,
  autoFlip: false,
};

let settings = loadSettings();
let gameState = createInitialState({ variant: settings.variant });
let history = [];

// Estado de seleção e captura passo-a-passo
let selectedOrigin = null; // [r, c]
let activeSequences = [];
let stepIndex = 0;
let hintMove = null;
let hintTimer = null;

// Controle da IA
let aiWorker = null;
let aiBusy = false;
let aiRequestId = 0;
let aiTimer = null;

// Controle de PWA install prompt
let deferredInstallPrompt = null;
let waitingWorker = null;

// DOM Elements
const els = {
  boardFrame: document.getElementById('boardFrame'),
  boardGrid: document.getElementById('boardGrid'),
  statusBanner: document.getElementById('statusBanner'),
  variantLabel: document.getElementById('variantLabel'),
  topPlayerBar: document.getElementById('topPlayerBar'),
  bottomPlayerBar: document.getElementById('bottomPlayerBar'),
  topDisc: document.getElementById('topDisc'),
  bottomDisc: document.getElementById('bottomDisc'),
  topName: document.getElementById('topName'),
  bottomName: document.getElementById('bottomName'),
  topSub: document.getElementById('topSub'),
  bottomSub: document.getElementById('bottomSub'),
  topPiecesCount: document.getElementById('topPiecesCount'),
  bottomPiecesCount: document.getElementById('bottomPiecesCount'),
  topCapturedCount: document.getElementById('topCapturedCount'),
  bottomCapturedCount: document.getElementById('bottomCapturedCount'),
  soundToggleBtn: document.getElementById('soundToggleBtn'),
  soundIcon: document.getElementById('soundIcon'),
  installBtn: document.getElementById('installBtn'),
  rulesBtn: document.getElementById('rulesBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  newGameBtn: document.getElementById('newGameBtn'),
  undoBtn: document.getElementById('undoBtn'),
  hintBtn: document.getElementById('hintBtn'),
  themeBtn: document.getElementById('themeBtn'),
  modeQuickBtn: document.getElementById('modeQuickBtn'),
  modeQuickLabel: document.getElementById('modeQuickLabel'),
  applyNewGameBtn: document.getElementById('applyNewGameBtn'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  metaThemeColor: document.getElementById('metaThemeColor'),
  updateToast: document.getElementById('updateToast'),
  reloadAppBtn: document.getElementById('reloadAppBtn'),
  prefSound: document.getElementById('prefSound'),
  prefHaptics: document.getElementById('prefHaptics'),
  prefCoords: document.getElementById('prefCoords'),
  prefAutoFlip: document.getElementById('prefAutoFlip'),
  difficultyGroup: document.getElementById('difficultyGroup'),
  humanColorGroup: document.getElementById('humanColorGroup'),
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function saveGame() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        gameState,
        history: history.slice(-40),
      })
    );
  } catch {
    // ignore
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.gameState && Array.isArray(parsed.gameState.board)) {
      gameState = parsed.gameState;
      history = Array.isArray(parsed.history) ? parsed.history : [];
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function initAIWorker() {
  if (typeof Worker === 'undefined') return;
  try {
    aiWorker = new Worker('./js/ai-worker.js', { type: 'module' });
    aiWorker.addEventListener('message', (e) => {
      const { id, move, error } = e.data;
      if (id !== aiRequestId) return;
      aiBusy = false;
      if (error || !move) {
        const fallback = chooseBestMove(gameState, settings.difficulty);
        if (fallback) executeCommittedMove(fallback);
        return;
      }
      executeCommittedMove(move);
    });
    aiWorker.addEventListener('error', () => {
      aiWorker = null;
    });
  } catch {
    aiWorker = null;
  }
}

function cancelPendingAI() {
  aiRequestId++;
  aiBusy = false;
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
}

function isHumanTurn() {
  if (gameState.winner) return false;
  if (settings.mode === 'pvp') return true;
  return gameState.turn === settings.humanColor;
}

function isBoardFlipped() {
  if (settings.mode === 'ai') {
    return settings.humanColor === BLACK;
  }
  return settings.autoFlip && gameState.turn === BLACK;
}

function clearSelection() {
  selectedOrigin = null;
  activeSequences = [];
  stepIndex = 0;
}

function clearHint() {
  hintMove = null;
  if (hintTimer) {
    clearTimeout(hintTimer);
    hintTimer = null;
  }
}

function buildBoardGrid() {
  els.boardGrid.innerHTML = '';
  const files = 'abcdefgh';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = document.createElement('button');
      sq.type = 'button';
      sq.className = `square ${isDarkSquare(r, c) ? 'dark' : 'light'}`;
      sq.dataset.r = String(r);
      sq.dataset.c = String(c);
      sq.setAttribute('aria-label', `Casa ${files[c]}${8 - r}`);

      if (c === 0) {
        const rankEl = document.createElement('span');
        rankEl.className = 'coord-label coord-rank';
        rankEl.textContent = String(8 - r);
        sq.appendChild(rankEl);
      }
      if (r === 7) {
        const fileEl = document.createElement('span');
        fileEl.className = 'coord-label coord-file';
        fileEl.textContent = files[c];
        sq.appendChild(fileEl);
      }

      sq.addEventListener('click', () => onSquareTap(r, c));
      els.boardGrid.appendChild(sq);
    }
  }
}

function createCrownSVG() {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'crown-svg');
  svg.setAttribute('fill', 'currentColor');
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute(
    'd',
    'M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z'
  );
  svg.appendChild(path);
  return svg;
}

function render() {
  const legalMoves = getLegalMoves(gameState);
  const mustCapture = legalMoves.length > 0 && legalMoves[0].captured.length > 0;
  const maxCaptureCount = mustCapture ? legalMoves[0].captured.length : 0;

  // Peças que possuem lances legais (destacar se captura obrigatória)
  const mandatoryPieces = new Set();
  if (mustCapture && isHumanTurn() && !aiBusy) {
    for (const m of legalMoves) {
      mandatoryPieces.add(`${m.from[0]},${m.from[1]}`);
    }
  }

  // Posição virtual da peça selecionada durante captura em etapas
  let virtualPiecePos = null;
  const ghostCaptured = new Set();
  if (selectedOrigin && stepIndex > 0 && activeSequences.length > 0) {
    virtualPiecePos = activeSequences[0].steps[stepIndex - 1];
    for (let i = 0; i < stepIndex; i++) {
      const cap = activeSequences[0].captured[i];
      if (cap) ghostCaptured.add(`${cap[0]},${cap[1]}`);
    }
  }

  // Casas válidas para o próximo toque
  const validTargets = new Map();
  const trailDots = new Set();
  for (const seq of activeSequences) {
    const nextStep = seq.steps[stepIndex];
    if (nextStep) {
      validTargets.set(`${nextStep[0]},${nextStep[1]}`, seq.captured.length > 0);
    }
    if (activeSequences.length === 1) {
      for (let i = stepIndex + 1; i < seq.steps.length; i++) {
        trailDots.add(`${seq.steps[i][0]},${seq.steps[i][1]}`);
      }
    }
  }

  // Último lance
  const lastSquares = new Set();
  if (gameState.lastMove) {
    lastSquares.add(`${gameState.lastMove.from[0]},${gameState.lastMove.from[1]}`);
    lastSquares.add(`${gameState.lastMove.to[0]},${gameState.lastMove.to[1]}`);
  }

  // Dica
  const hintSquares = new Set();
  if (hintMove) {
    hintSquares.add(`${hintMove.from[0]},${hintMove.from[1]}`);
    hintSquares.add(`${hintMove.steps[0][0]},${hintMove.steps[0][1]}`);
    hintSquares.add(`${hintMove.to[0]},${hintMove.to[1]}`);
  }

  // Orientação do tabuleiro
  const flipped = isBoardFlipped();
  els.boardFrame.classList.toggle('flipped', flipped);

  // Renderizar cada casa
  const squares = els.boardGrid.children;
  for (let idx = 0; idx < 64; idx++) {
    const sq = squares[idx];
    const r = Number(sq.dataset.r);
    const c = Number(sq.dataset.c);
    const key = `${r},${c}`;

    // Limpar peças e dots anteriores mantendo labels de coordenadas
    const toRemove = sq.querySelectorAll('.piece, .move-dot');
    toRemove.forEach((el) => el.remove());

    sq.classList.remove('selected', 'last-move', 'valid-capture', 'trail-dot', 'hint-square');

    if (lastSquares.has(key)) sq.classList.add('last-move');
    if (hintSquares.has(key)) sq.classList.add('hint-square');

    const isSelectedSquare =
      (virtualPiecePos && virtualPiecePos[0] === r && virtualPiecePos[1] === c) ||
      (!virtualPiecePos && selectedOrigin && selectedOrigin[0] === r && selectedOrigin[1] === c);

    if (isSelectedSquare) sq.classList.add('selected');

    // Peça nesta casa (considerando peça em movimento virtual no meio de captura múltipla)
    let pieceHere = gameState.board[r][c];
    if (virtualPiecePos && selectedOrigin) {
      if (r === selectedOrigin[0] && c === selectedOrigin[1]) {
        pieceHere = null;
      } else if (r === virtualPiecePos[0] && c === virtualPiecePos[1]) {
        pieceHere = gameState.board[selectedOrigin[0]][selectedOrigin[1]];
      }
    }

    if (pieceHere) {
      const pieceEl = document.createElement('div');
      pieceEl.className = `piece ${isWhite(pieceHere) ? 'white' : 'black'}`;
      if (isSelectedSquare) pieceEl.classList.add('selected');
      if (mandatoryPieces.has(key) && !selectedOrigin) pieceEl.classList.add('must-capture');
      if (ghostCaptured.has(key)) pieceEl.classList.add('ghost-captured');
      if (
        gameState.lastMove &&
        gameState.lastMove.to[0] === r &&
        gameState.lastMove.to[1] === c &&
        !selectedOrigin
      ) {
        pieceEl.classList.add('just-moved');
      }

      if (isKing(pieceHere)) {
        pieceEl.appendChild(createCrownSVG());
      }
      sq.appendChild(pieceEl);
    }

    if (validTargets.has(key)) {
      const isCap = validTargets.get(key);
      if (isCap) sq.classList.add('valid-capture');
      const dot = document.createElement('div');
      dot.className = 'move-dot';
      sq.appendChild(dot);
    } else if (trailDots.has(key)) {
      sq.classList.add('trail-dot');
    }
  }

  renderPlayersAndStatus(mustCapture, maxCaptureCount);
  els.undoBtn.disabled = history.length === 0 || aiBusy;
  els.hintBtn.disabled = Boolean(gameState.winner) || !isHumanTurn() || aiBusy;
}

function renderPlayersAndStatus(mustCapture, maxCaptureCount) {
  const counts = countPieces(gameState.board);
  const wCaptured = 12 - counts.b;
  const bCaptured = 12 - counts.w;

  const flipped = isBoardFlipped();
  const topColor = flipped ? WHITE : BLACK;
  const bottomColor = flipped ? BLACK : WHITE;

  const diffLabels = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };
  const labelFor = (color) => {
    if (settings.mode === 'ai') {
      return color === settings.humanColor
        ? 'Você'
        : `IA (${diffLabels[settings.difficulty]})`;
    }
    return color === WHITE ? 'Jogador 1' : 'Jogador 2';
  };

  const configureBar = (bar, disc, nameEl, subEl, piecesEl, capEl, color) => {
    disc.className = `player-disc ${color === WHITE ? 'white' : 'black'}`;
    nameEl.textContent = labelFor(color);
    const isTurn = !gameState.winner && gameState.turn === color;
    bar.classList.toggle('active-turn', isTurn);

    const colorText = color === WHITE ? 'Brancas' : 'Pretas';
    const turnText = gameState.winner
      ? 'Partida encerrada'
      : isTurn
      ? settings.mode === 'ai' && color !== settings.humanColor
        ? 'Pensando...'
        : 'Sua vez'
      : 'Aguardando';
    subEl.textContent = `${colorText} • ${turnText}`;

    piecesEl.textContent = String(color === WHITE ? counts.w : counts.b);
    capEl.textContent = `+${color === WHITE ? wCaptured : bCaptured}`;
  };

  configureBar(
    els.topPlayerBar,
    els.topDisc,
    els.topName,
    els.topSub,
    els.topPiecesCount,
    els.topCapturedCount,
    topColor
  );
  configureBar(
    els.bottomPlayerBar,
    els.bottomDisc,
    els.bottomName,
    els.bottomSub,
    els.bottomPiecesCount,
    els.bottomCapturedCount,
    bottomColor
  );

  // Header labels
  els.variantLabel.textContent =
    gameState.variant === VARIANT_BRAZILIAN ? 'Brasileiras 8×8' : 'Clássicas 8×8';
  els.modeQuickLabel.textContent = settings.mode === 'ai' ? 'vs IA' : '2 Jog.';

  // Status banner
  els.statusBanner.classList.remove('alert', 'thinking');
  if (gameState.winner) {
    if (gameState.winner === 'draw') {
      els.statusBanner.textContent = 'Empate! Partida finalizada.';
    } else {
      const winnerName = labelFor(gameState.winner);
      const colorName = gameState.winner === WHITE ? 'Brancas' : 'Pretas';
      els.statusBanner.textContent = `${winnerName} (${colorName}) venceu!`;
    }
  } else if (aiBusy) {
    els.statusBanner.classList.add('thinking');
    els.statusBanner.textContent = 'IA analisando melhor jogada...';
  } else if (stepIndex > 0) {
    els.statusBanner.classList.add('alert');
    els.statusBanner.textContent = 'Continue a captura obrigatória!';
  } else if (mustCapture) {
    els.statusBanner.classList.add('alert');
    if (gameState.variant === VARIANT_BRAZILIAN && maxCaptureCount > 1) {
      els.statusBanner.textContent = `Captura obrigatória! Lei da Maioria: ${maxCaptureCount} peças`;
    } else {
      els.statusBanner.textContent = 'Captura obrigatória disponível!';
    }
  } else {
    const activeName =
      settings.mode === 'pvp'
        ? `Vez das ${gameState.turn === WHITE ? 'Brancas' : 'Pretas'}`
        : 'Sua vez — escolha uma peça';
    const drawWarn =
      gameState.noProgressPlies >= 24
        ? ` (empate em ${Math.ceil((40 - gameState.noProgressPlies) / 2)} lances)`
        : '';
    els.statusBanner.textContent = activeName + drawWarn;
  }
}

function onSquareTap(r, c) {
  if (gameState.winner || aiBusy || !isHumanTurn()) return;
  clearHint();

  // 1. Se já existe peça selecionada, verificar se tocou em um destino válido da etapa atual
  if (selectedOrigin && activeSequences.length > 0) {
    const matching = activeSequences.filter(
      (seq) => seq.steps[stepIndex] && seq.steps[stepIndex][0] === r && seq.steps[stepIndex][1] === c
    );

    if (matching.length > 0) {
      if (matching.length === 1 && matching[0].steps.length === stepIndex + 1) {
        executeCommittedMove(matching[0]);
        return;
      }
      // Ainda há mais capturas nesta cadeia (ou caminhos com mesmo passo intermediário)
      const finishedHere = matching.every((seq) => seq.steps.length === stepIndex + 1);
      if (finishedHere) {
        executeCommittedMove(matching[0]);
        return;
      }
      activeSequences = matching;
      stepIndex++;
      sound.playCapture();
      render();
      return;
    }

    // Se tocou na mesma peça selecionada antes de iniciar captura, desseleciona
    if (stepIndex === 0 && selectedOrigin[0] === r && selectedOrigin[1] === c) {
      clearSelection();
      render();
      return;
    }
  }

  // 2. Tentar selecionar uma peça do jogador atual
  const clickedPiece = gameState.board[r][c];
  if (clickedPiece && getOwner(clickedPiece) === gameState.turn) {
    const legal = getLegalMoves(gameState);
    const forPiece = legal.filter((m) => m.from[0] === r && m.from[1] === c);

    if (forPiece.length > 0) {
      selectedOrigin = [r, c];
      activeSequences = forPiece;
      stepIndex = 0;
      sound.vibrate(8);
      render();
      return;
    }

    // Tocou em peça própria que não pode jogar (ex: outra peça tem captura obrigatória)
    sound.playInvalid();
    clearSelection();
    render();
    return;
  }

  // Toque em casa vazia inválida
  if (selectedOrigin) {
    clearSelection();
    render();
  }
}

function executeCommittedMove(move) {
  clearSelection();
  clearHint();
  history.push(gameState);
  gameState = applyMove(gameState, move);
  saveGame();

  if (gameState.winner) {
    sound.playWin();
  } else if (move.promotes) {
    sound.playKing();
  } else if (move.captured.length > 0) {
    sound.playCapture();
  } else {
    sound.playMove();
  }

  render();

  if (gameState.winner) {
    setTimeout(showGameOverModal, 360);
    return;
  }

  maybeTriggerAI();
}

function maybeTriggerAI() {
  if (gameState.winner) return;
  if (settings.mode !== 'ai') return;
  if (gameState.turn === settings.humanColor) return;

  cancelPendingAI();
  aiBusy = true;
  const reqId = ++aiRequestId;
  render();

  const delay = settings.difficulty === 'easy' ? 240 : 180;
  aiTimer = setTimeout(() => {
    if (reqId !== aiRequestId) return;
    if (aiWorker) {
      aiWorker.postMessage({
        id: reqId,
        state: gameState,
        difficulty: settings.difficulty,
      });
    } else {
      const move = chooseBestMove(gameState, settings.difficulty);
      if (reqId !== aiRequestId) return;
      aiBusy = false;
      if (move) executeCommittedMove(move);
      else render();
    }
  }, delay);
}

function startNewGame(customSettings = null) {
  cancelPendingAI();
  clearSelection();
  clearHint();
  if (customSettings) {
    settings = { ...settings, ...customSettings };
    saveSettings();
  }
  gameState = createInitialState({ variant: settings.variant });
  history = [];
  saveGame();
  applyVisualSettings();
  render();
  maybeTriggerAI();
}

function undoMove() {
  if (history.length === 0 || aiBusy) return;
  clearSelection();
  clearHint();

  if (settings.mode === 'ai') {
    // Desfaz até voltar para a vez do jogador humano
    while (history.length > 0) {
      gameState = history.pop();
      if (gameState.turn === settings.humanColor) break;
    }
  } else {
    gameState = history.pop();
  }

  saveGame();
  render();
}

function showHint() {
  if (gameState.winner || aiBusy || !isHumanTurn()) return;
  const move = chooseBestMove(gameState, 'medium');
  if (!move) return;
  clearHint();
  hintMove = move;
  selectedOrigin = [...move.from];
  activeSequences = getLegalMoves(gameState).filter(
    (m) => m.from[0] === move.from[0] && m.from[1] === move.from[1]
  );
  stepIndex = 0;
  sound.vibrate(10);
  render();
  els.statusBanner.textContent = `Dica: ${formatMoveNotation(move)}`;

  hintTimer = setTimeout(() => {
    clearHint();
    render();
  }, 2600);
}

function showGameOverModal() {
  const counts = countPieces(gameState.board);
  const emojiEl = document.getElementById('resultEmoji');
  const titleEl = document.getElementById('resultTitle');
  const reasonEl = document.getElementById('resultReason');

  if (gameState.winner === 'draw') {
    emojiEl.textContent = '🤝';
    titleEl.textContent = 'Empate!';
    reasonEl.textContent =
      gameState.endReason === 'twenty_moves'
        ? '20 lances consecutivos sem captura ou avanço de pedra.'
        : 'Mesma posição repetida 3 vezes.';
  } else {
    const humanWon =
      settings.mode === 'ai' ? gameState.winner === settings.humanColor : true;
    emojiEl.textContent = humanWon ? '🏆' : '🤖';
    if (settings.mode === 'ai') {
      titleEl.textContent = humanWon ? 'Você Venceu!' : 'A IA Venceu!';
    } else {
      titleEl.textContent =
        gameState.winner === WHITE ? 'Brancas Venceram!' : 'Pretas Venceram!';
    }
    reasonEl.textContent =
      gameState.endReason === 'no_pieces'
        ? 'Todas as peças adversárias foram capturadas.'
        : 'O adversário ficou sem movimentos válidos.';
  }

  document.getElementById('statPlies').textContent = String(gameState.ply);
  document.getElementById('statWhiteLeft').textContent = String(counts.w);
  document.getElementById('statBlackLeft').textContent = String(counts.b);
  openModal('gameOverModal');
}

function applyVisualSettings() {
  document.body.dataset.theme = settings.theme;
  document.body.classList.toggle('hide-coords', !settings.coords);
  if (els.metaThemeColor) {
    els.metaThemeColor.setAttribute('content', THEME_META_COLORS[settings.theme] || '#12100e');
  }
  sound.soundEnabled = settings.sound;
  sound.hapticsEnabled = settings.haptics;
  els.soundIcon.textContent = settings.sound ? '🔊' : '🔇';

  // Sincronizar UI do modal de configurações
  syncSegmented('modeSegment', settings.mode);
  syncSegmented('difficultySegment', settings.difficulty);
  syncSegmented('colorSegment', settings.humanColor);
  syncSegmented('variantSegment', settings.variant);
  syncSegmented('themeSegment', settings.theme);

  els.prefSound.checked = settings.sound;
  els.prefHaptics.checked = settings.haptics;
  els.prefCoords.checked = settings.coords;
  els.prefAutoFlip.checked = settings.autoFlip;

  const isAI = settings.mode === 'ai';
  els.difficultyGroup.style.display = isAI ? 'block' : 'none';
  els.humanColorGroup.style.display = isAI ? 'block' : 'none';
}

function syncSegmented(containerId, activeValue) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.value === activeValue);
  });
}

function getSegmentedValue(containerId) {
  const container = document.getElementById(containerId);
  const active = container?.querySelector('.seg-btn.active');
  return active ? active.dataset.value : null;
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

function setupModals() {
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  ['modeSegment', 'difficultySegment', 'colorSegment', 'variantSegment', 'themeSegment'].forEach(
    (segId) => {
      const el = document.getElementById(segId);
      el?.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          el.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');

          if (segId === 'modeSegment') {
            const isAI = btn.dataset.value === 'ai';
            els.difficultyGroup.style.display = isAI ? 'block' : 'none';
            els.humanColorGroup.style.display = isAI ? 'block' : 'none';
          }
          if (segId === 'themeSegment') {
            settings.theme = btn.dataset.value;
            saveSettings();
            applyVisualSettings();
          }
        });
      });
    }
  );
}

function bindEvents() {
  els.soundToggleBtn.addEventListener('click', () => {
    settings.sound = !settings.sound;
    saveSettings();
    applyVisualSettings();
  });

  els.rulesBtn.addEventListener('click', () => openModal('rulesModal'));
  els.settingsBtn.addEventListener('click', () => {
    applyVisualSettings();
    openModal('settingsModal');
  });

  els.newGameBtn.addEventListener('click', () => startNewGame());
  els.playAgainBtn.addEventListener('click', () => {
    closeModal('gameOverModal');
    startNewGame();
  });
  els.undoBtn.addEventListener('click', undoMove);
  els.hintBtn.addEventListener('click', showHint);

  els.themeBtn.addEventListener('click', () => {
    const idx = THEMES.indexOf(settings.theme);
    settings.theme = THEMES[(idx + 1) % THEMES.length];
    saveSettings();
    applyVisualSettings();
  });

  els.modeQuickBtn.addEventListener('click', () => {
    applyVisualSettings();
    openModal('settingsModal');
  });

  els.prefSound.addEventListener('change', (e) => {
    settings.sound = e.target.checked;
    saveSettings();
    applyVisualSettings();
  });
  els.prefHaptics.addEventListener('change', (e) => {
    settings.haptics = e.target.checked;
    saveSettings();
    applyVisualSettings();
  });
  els.prefCoords.addEventListener('change', (e) => {
    settings.coords = e.target.checked;
    saveSettings();
    applyVisualSettings();
    render();
  });
  els.prefAutoFlip.addEventListener('change', (e) => {
    settings.autoFlip = e.target.checked;
    saveSettings();
    render();
  });

  els.applyNewGameBtn.addEventListener('click', () => {
    const nextSettings = {
      mode: getSegmentedValue('modeSegment') || settings.mode,
      difficulty: getSegmentedValue('difficultySegment') || settings.difficulty,
      humanColor: getSegmentedValue('colorSegment') || settings.humanColor,
      variant: getSegmentedValue('variantSegment') || settings.variant,
      theme: getSegmentedValue('themeSegment') || settings.theme,
      sound: els.prefSound.checked,
      haptics: els.prefHaptics.checked,
      coords: els.prefCoords.checked,
      autoFlip: els.prefAutoFlip.checked,
    };
    closeModal('settingsModal');
    startNewGame(nextSettings);
  });

  // Botão de instalação PWA
  els.installBtn.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      if (outcome === 'accepted') {
        deferredInstallPrompt = null;
        els.installBtn.classList.add('hidden');
      }
    } else {
      openModal('iosInstallModal');
    }
  });

  els.reloadAppBtn.addEventListener('click', () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  });
}

function setupPWA() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // Mostrar botão Instalar no iOS Safari quando ainda não está instalado
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS && !isStandalone) {
    els.installBtn.classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandalone) {
      els.installBtn.classList.remove('hidden');
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    els.installBtn.classList.add('hidden');
  });

  // Status online / offline
  const syncOnlineState = () => {
    document.body.classList.toggle('is-offline', !navigator.onLine);
  };
  window.addEventListener('online', syncOnlineState);
  window.addEventListener('offline', syncOnlineState);
  syncOnlineState();

  // Registrar Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });

        if (reg.waiting) {
          waitingWorker = reg.waiting;
          els.updateToast.classList.remove('hidden');
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorker = newWorker;
              els.updateToast.classList.remove('hidden');
            }
          });
        });

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      } catch {
        // Falha silenciosa caso servido fora de HTTPS/localhost
      }
    });
  }
}

function init() {
  buildBoardGrid();
  setupModals();
  bindEvents();
  initAIWorker();
  applyVisualSettings();
  loadSavedGame();
  render();
  setupPWA();
  maybeTriggerAI();
}

init();
