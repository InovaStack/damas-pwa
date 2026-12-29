'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Home,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BLACK,
  VARIANT_BRAZILIAN,
  VARIANT_CLASSIC,
  WHITE,
  applyMove,
  countPieces,
  createInitialState,
  formatMoveNotation,
  getLegalMoves,
  getOwner,
  isDarkSquare,
  isKing,
  isWhite,
  type Coord,
  type GameState,
  type Move,
  type PlayerColor,
  type Variant,
} from '../lib/engine.ts';
import { chooseBestMove, type Difficulty } from '../lib/ai.ts';
import { sound } from '../lib/sound.ts';
import ArenaHub, { type HubTab } from './ArenaHub.tsx';
import {
  ARENAS_CONFIG,
  LEGACY_PROGRESSION_KEY,
  PROGRESSION_STORAGE_KEY,
  createInitialProgression,
  migrateProgression,
  resolveMatchTrophies,
  type PlayerProgression,
  type RankedMode,
} from '../lib/progression.ts';
import {
  BlackCrestEmblem,
  DockDicaIcon,
  DockEncerrarIcon,
  DockNovoIcon,
  PlayerShieldAvatarIcon,
  VikingAvatarIcon,
  WhiteShieldEmblem,
} from './ArenaPieces.tsx';

type ThemeId = 'arena' | 'navy' | 'wood';
type GameMode = 'ai' | 'pvp';
type ModalId = 'settings' | 'rules' | 'gameover' | 'ios' | 'confirm_exit' | null;

interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  humanColor: PlayerColor;
  variant: Variant;
  theme: ThemeId;
  sound: boolean;
  haptics: boolean;
  coords: boolean;
  autoFlip: boolean;
  depth3d: boolean;
  limitHints: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEY = 'damas_arena_state_v1';
const SETTINGS_KEY = 'damas_arena_settings_v1';
const MAX_HINTS_PER_MATCH = 3;
const THEME_META_COLORS: Record<ThemeId, string> = {
  arena: '#070e1c',
  navy: '#040a17',
  wood: '#120d09',
};

const AI_DELAY_RANGE_MS: Record<Difficulty, { min: number; jitter: number }> = {
  easy: { min: 620, jitter: 260 },
  medium: { min: 740, jitter: 320 },
  hard: { min: 850, jitter: 350 },
};

function getAiResponseDelayMs(difficulty: Difficulty): number {
  const range = AI_DELAY_RANGE_MS[difficulty] || AI_DELAY_RANGE_MS.medium;
  return range.min + Math.floor(Math.random() * range.jitter);
}

const DEFAULT_SETTINGS: GameSettings = {
  mode: 'ai',
  difficulty: 'medium',
  humanColor: WHITE,
  variant: VARIANT_BRAZILIAN,
  theme: 'arena',
  sound: true,
  haptics: true,
  coords: true,
  autoFlip: false,
  depth3d: true,
  limitHints: true,
};

const FILES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export default function DamasGame() {
  const [screen, setScreen] = useState<'hub' | 'game'>('hub');
  const [hubTab, setHubTab] = useState<HubTab>('arenas');
  const [progression, setProgression] = useState<PlayerProgression>(() =>
    createInitialProgression()
  );
  const [matchRewards, setMatchRewards] = useState<{
    deltaTrophies: number;
    deltaGold: number;
    deltaGems: number;
    streakBonus: number;
    winStreak: number;
    shieldUsed: boolean;
    shieldPreventedDemotion: boolean;
    shieldRemaining: number;
    promotedArenaName: string | null;
  } | null>(null);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [draftSettings, setDraftSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState({ variant: VARIANT_BRAZILIAN })
  );
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintBusy, setHintBusy] = useState(false);
  const [selectedOrigin, setSelectedOrigin] = useState<Coord | null>(null);
  const [activeSequences, setActiveSequences] = useState<Move[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalId>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const aiRequestIdRef = useRef(0);
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aiTurnStartedAtRef = useRef(0);
  const aiMinDelayRef = useRef(0);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const progressionRef = useRef(progression);
  progressionRef.current = progression;
  const hintRequestIdRef = useRef(0);
  const matchCapturesRef = useRef(0);
  const matchKingsRef = useRef(0);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

  useEffect(() => {
    let loadedSettings = DEFAULT_SETTINGS;
    try {
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        loadedSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
      }
    } catch {
      // ignore
    }
    setSettings(loadedSettings);
    setDraftSettings(loadedSettings);

    try {
      const rawProg =
        localStorage.getItem(PROGRESSION_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_PROGRESSION_KEY);
      if (rawProg) {
        const parsedProg = JSON.parse(rawProg);
        setProgression(migrateProgression(parsedProg));
      }
    } catch {
      // ignore
    }

    try {
      const rawGame = localStorage.getItem(STORAGE_KEY);
      if (rawGame) {
        const parsed = JSON.parse(rawGame);
        if (parsed?.gameState?.board) {
          setGameState(parsed.gameState);
          setHintsUsed(typeof parsed.hintsUsed === 'number' ? parsed.hintsUsed : 0);
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);

    if (typeof Worker !== 'undefined') {
      try {
        const worker = new Worker(new URL('../workers/ai.worker.ts', import.meta.url));
        worker.addEventListener('message', (e) => {
          const { id, kind = 'move', move, error } = e.data;
          if (kind === 'hint') {
            if (id !== hintRequestIdRef.current) return;
            setHintBusy(false);
            if (!error && move) {
              applyHintMoveRef.current(move);
            }
            return;
          }
          if (id !== aiRequestIdRef.current) return;
          if (error || !move) {
            const fallback = chooseBestMove(stateRef.current, settingsRef.current.difficulty);
            if (fallback) {
              deliverAiMoveRef.current(id, fallback);
            } else {
              setAiBusy(false);
            }
            return;
          }
          deliverAiMoveRef.current(id, move);
        });
        workerRef.current = worker;
      } catch {
        workerRef.current = null;
      }
    }

    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIOS && !isStandalone) setShowInstallBtn(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      if (!isStandalone) setShowInstallBtn(true);
    };
    const onInstalled = () => {
      deferredPromptRef.current = null;
      setShowInstallBtn(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .then((reg) => {
          if (reg.waiting) {
            waitingWorkerRef.current = reg.waiting;
            setUpdateReady(true);
          }
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorkerRef.current = nw;
                setUpdateReady(true);
              }
            });
          });
        })
        .catch(() => {});

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }

    return () => {
      workerRef.current?.terminate();
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, [basePath]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute('data-theme', settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_META_COLORS[settings.theme]);
    sound.soundEnabled = settings.sound;
    sound.hapticsEnabled = settings.haptics;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(progression));
    } catch {
      // ignore
    }
  }, [progression, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ gameState, hintsUsed })
      );
    } catch {
      // ignore
    }
  }, [gameState, hintsUsed, hydrated]);

  const clearSelection = () => {
    setSelectedOrigin(null);
    setActiveSequences([]);
    setStepIndex(0);
  };

  const clearHint = () => {
    setHintMove(null);
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
  };

  const cancelPendingAI = () => {
    aiRequestIdRef.current += 1;
    setAiBusy(false);
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  };

  const commitMove = (move: Move) => {
    clearSelection();
    clearHint();
    const cur = stateRef.current;
    const cfg = settingsRef.current;
    const isHumanActor = cfg.mode === 'pvp' || cur.turn === cfg.humanColor;
    if (isHumanActor) {
      matchCapturesRef.current += move.captured.length;
      if (move.promotes) matchKingsRef.current += 1;
    }

    const next = applyMove(cur, move);
    setGameState(next);

    if (next.winner) sound.playWin();
    else if (move.promotes) sound.playKing();
    else if (move.captured.length > 0) sound.playCapture();
    else sound.playMove();

    if (next.winner) {
      const outcome: 'win' | 'loss' | 'draw' =
        next.winner === 'draw'
          ? 'draw'
          : cfg.mode === 'pvp'
          ? 'win'
          : next.winner === cfg.humanColor
          ? 'win'
          : 'loss';

      const rankedMode: RankedMode =
        cfg.mode === 'pvp'
          ? 'local_2p'
          : cfg.difficulty === 'easy'
          ? 'ai_easy'
          : cfg.difficulty === 'hard'
          ? 'ai_hard'
          : 'ai_medium';

      const rewardRes = resolveMatchTrophies(progressionRef.current, {
        outcome,
        rankedMode,
        capturesByHuman: matchCapturesRef.current,
        kingsByHuman: matchKingsRef.current,
      });
      setProgression(rewardRes.next);
      setMatchRewards({
        deltaTrophies: rewardRes.deltaTrophies,
        deltaGold: rewardRes.deltaGold,
        deltaGems: rewardRes.deltaGems,
        streakBonus: rewardRes.streakBonus,
        winStreak: rewardRes.next.winStreak,
        shieldUsed: rewardRes.shieldUsed,
        shieldPreventedDemotion: rewardRes.shieldPreventedDemotion,
        shieldRemaining: rewardRes.next.demotionShieldRemaining,
        promotedArenaName: rewardRes.promotedToArena
          ? `Arena ${rewardRes.promotedToArena.number} • ${rewardRes.promotedToArena.name}`
          : null,
      });
      setTimeout(() => setActiveModal('gameover'), 360);
    }
  };

  const commitMoveRef = useRef(commitMove);
  commitMoveRef.current = commitMove;

  const deliverAiMove = (reqId: number, move: Move) => {
    if (reqId !== aiRequestIdRef.current) return;
    const elapsed = Date.now() - aiTurnStartedAtRef.current;
    const remaining = Math.max(0, aiMinDelayRef.current - elapsed);
    const finalize = () => {
      if (reqId !== aiRequestIdRef.current) return;
      setAiBusy(false);
      commitMoveRef.current(move);
    };
    if (remaining > 0) {
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
      aiTimerRef.current = setTimeout(finalize, remaining);
    } else {
      finalize();
    }
  };

  const deliverAiMoveRef = useRef(deliverAiMove);
  deliverAiMoveRef.current = deliverAiMove;

  useEffect(() => {
    if (
      !hydrated ||
      screen !== 'game' ||
      gameState.winner ||
      settings.mode !== 'ai' ||
      gameState.turn === settings.humanColor
    ) {
      cancelPendingAI();
      return;
    }

    cancelPendingAI();
    setAiBusy(true);
    const reqId = ++aiRequestIdRef.current;
    aiTurnStartedAtRef.current = Date.now();
    aiMinDelayRef.current = getAiResponseDelayMs(settings.difficulty);

    aiTimerRef.current = setTimeout(() => {
      if (reqId !== aiRequestIdRef.current) return;
      if (workerRef.current) {
        workerRef.current.postMessage({
          id: reqId,
          kind: 'move',
          state: gameState,
          difficulty: settings.difficulty,
        });
      } else {
        const mv = chooseBestMove(gameState, settings.difficulty);
        if (reqId !== aiRequestIdRef.current) return;
        if (mv) {
          deliverAiMoveRef.current(reqId, mv);
        } else {
          setAiBusy(false);
        }
      }
    }, 180);

    return () => {
      aiRequestIdRef.current += 1;
      if (aiTimerRef.current) {
        clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [gameState, screen, settings.mode, settings.humanColor, settings.difficulty, hydrated]);

  const legalMoves = useMemo(() => getLegalMoves(gameState), [gameState]);
  const mustCapture = legalMoves.length > 0 && legalMoves[0].captured.length > 0;
  const maxCaptureCount = mustCapture ? legalMoves[0].captured.length : 0;

  const isHumanTurn =
    !gameState.winner &&
    (settings.mode === 'pvp' || gameState.turn === settings.humanColor);

  const isFlipped =
    settings.mode === 'ai'
      ? settings.humanColor === BLACK
      : settings.autoFlip && gameState.turn === BLACK;

  const counts = useMemo(() => countPieces(gameState.board), [gameState.board]);

  const mandatoryPieces = useMemo(() => {
    const set = new Set<string>();
    if (mustCapture && isHumanTurn && !aiBusy) {
      for (const m of legalMoves) {
        set.add(`${m.from[0]},${m.from[1]}`);
      }
    }
    return set;
  }, [legalMoves, mustCapture, isHumanTurn, aiBusy]);

  const virtualPiecePos =
    selectedOrigin && stepIndex > 0 && activeSequences.length > 0
      ? activeSequences[0].steps[stepIndex - 1]
      : null;

  const ghostCaptured = useMemo(() => {
    const set = new Set<string>();
    if (selectedOrigin && stepIndex > 0 && activeSequences.length > 0) {
      for (let i = 0; i < stepIndex; i++) {
        const cap = activeSequences[0].captured[i];
        if (cap) set.add(`${cap[0]},${cap[1]}`);
      }
    }
    return set;
  }, [selectedOrigin, stepIndex, activeSequences]);

  const validTargets = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const seq of activeSequences) {
      const nextStep = seq.steps[stepIndex];
      if (nextStep) {
        map.set(`${nextStep[0]},${nextStep[1]}`, seq.captured.length > 0);
      }
    }
    return map;
  }, [activeSequences, stepIndex]);

  const trailDots = useMemo(() => {
    const set = new Set<string>();
    if (activeSequences.length === 1) {
      for (let i = stepIndex + 1; i < activeSequences[0].steps.length; i++) {
        set.add(`${activeSequences[0].steps[i][0]},${activeSequences[0].steps[i][1]}`);
      }
    }
    return set;
  }, [activeSequences, stepIndex]);

  const handleSquareTap = (r: number, c: number) => {
    if (gameState.winner || aiBusy || !isHumanTurn) return;
    clearHint();

    if (selectedOrigin && activeSequences.length > 0) {
      const matching = activeSequences.filter(
        (seq) =>
          seq.steps[stepIndex] &&
          seq.steps[stepIndex][0] === r &&
          seq.steps[stepIndex][1] === c
      );

      if (matching.length > 0) {
        const finishedHere = matching.every((seq) => seq.steps.length === stepIndex + 1);
        if (finishedHere) {
          commitMove(matching[0]);
          return;
        }
        setActiveSequences(matching);
        setStepIndex((prev) => prev + 1);
        sound.playCapture();
        return;
      }

      if (stepIndex === 0 && selectedOrigin[0] === r && selectedOrigin[1] === c) {
        clearSelection();
        return;
      }
    }

    const clickedPiece = gameState.board[r][c];
    if (clickedPiece && getOwner(clickedPiece) === gameState.turn) {
      const forPiece = legalMoves.filter((m) => m.from[0] === r && m.from[1] === c);
      if (forPiece.length > 0) {
        setSelectedOrigin([r, c]);
        setActiveSequences(forPiece);
        setStepIndex(0);
        sound.vibrate(8);
        return;
      }
      sound.playInvalid();
      clearSelection();
      return;
    }

    if (selectedOrigin) clearSelection();
  };

  const startNewGame = (override?: GameSettings) => {
    cancelPendingAI();
    hintRequestIdRef.current += 1;
    setHintBusy(false);
    clearSelection();
    clearHint();
    matchCapturesRef.current = 0;
    matchKingsRef.current = 0;
    setHintsUsed(0);
    setMatchRewards(null);
    const nextCfg = override || settings;
    if (override) setSettings(override);
    setGameState(createInitialState({ variant: nextCfg.variant }));
    setActiveModal(null);
  };

  const handleEndMatchToMenu = () => {
    cancelPendingAI();
    hintRequestIdRef.current += 1;
    setHintBusy(false);
    clearSelection();
    clearHint();
    matchCapturesRef.current = 0;
    matchKingsRef.current = 0;
    setHintsUsed(0);
    setMatchRewards(null);
    setGameState(createInitialState({ variant: settings.variant }));
    setActiveModal(null);
    setScreen('hub');
  };

  const handleStartFromHub = (resumeSaved: boolean) => {
    const activeArena =
      ARENAS_CONFIG.find((a) => a.id === progression.selectedArena) || ARENAS_CONFIG[0];
    const nextCfg: GameSettings = { ...settings, theme: activeArena.themeKey };
    setSettings(nextCfg);
    setDraftSettings(nextCfg);
    if (!resumeSaved || gameState.winner) {
      startNewGame(nextCfg);
    }
    setScreen('game');
  };

  const applyHintMove = (mv: Move) => {
    clearHint();
    setHintMove(mv);
    setSelectedOrigin([...mv.from]);
    setActiveSequences(
      getLegalMoves(stateRef.current).filter(
        (m) => m.from[0] === mv.from[0] && m.from[1] === mv.from[1]
      )
    );
    setStepIndex(0);
    setHintsUsed((prev) => prev + 1);
    sound.vibrate(10);
    hintTimerRef.current = setTimeout(() => setHintMove(null), 2400);
  };

  const applyHintMoveRef = useRef(applyHintMove);
  applyHintMoveRef.current = applyHintMove;

  const hintsLeft = Math.max(0, MAX_HINTS_PER_MATCH - hintsUsed);

  const handleHint = () => {
    if (gameState.winner || aiBusy || hintBusy || !isHumanTurn) return;
    if (settings.limitHints && hintsLeft <= 0) {
      sound.playInvalid();
      return;
    }
    if (workerRef.current) {
      setHintBusy(true);
      const reqId = ++hintRequestIdRef.current;
      workerRef.current.postMessage({
        id: reqId,
        kind: 'hint',
        state: gameState,
        difficulty: 'hard',
      });
    } else {
      const mv = chooseBestMove(gameState, 'hard');
      if (mv) applyHintMove(mv);
    }
  };

  const handleInstall = async () => {
    if (deferredPromptRef.current) {
      await deferredPromptRef.current.prompt();
      const { outcome } = await deferredPromptRef.current.userChoice;
      if (outcome === 'accepted') {
        deferredPromptRef.current = null;
        setShowInstallBtn(false);
      }
    } else {
      setActiveModal('ios');
    }
  };

  const diffLabels: Record<Difficulty, string> = {
    easy: 'Fácil',
    medium: 'Médio',
    hard: 'Difícil',
  };

  const labelFor = (color: PlayerColor) => {
    if (settings.mode === 'ai') {
      return color === settings.humanColor
        ? progression.playerName || 'VOCÊ'
        : `IA (${diffLabels[settings.difficulty]})`;
    }
    return color === WHITE ? 'JOGADOR 1' : 'JOGADOR 2';
  };

  const activeArenaObj =
    ARENAS_CONFIG.find((a) => a.id === progression.selectedArena) || ARENAS_CONFIG[0];
  const hasSavedMatch = gameState.ply > 0 && !gameState.winner;

  const topColor: PlayerColor = isFlipped ? WHITE : BLACK;
  const bottomColor: PlayerColor = isFlipped ? BLACK : WHITE;

  const topPieces = topColor === WHITE ? counts.w : counts.b;
  const topCaptured = topColor === WHITE ? 12 - counts.b : 12 - counts.w;
  const topTurn = !gameState.winner && gameState.turn === topColor;

  const bottomPieces = bottomColor === WHITE ? counts.w : counts.b;
  const bottomCaptured = bottomColor === WHITE ? 12 - counts.b : 12 - counts.w;
  const bottomTurn = !gameState.winner && gameState.turn === bottomColor;

  let statusFrameClass = 'vs-status-frame';
  let ribbonText = 'SUA VEZ — Escolha uma Peça!';
  if (gameState.winner) {
    ribbonText =
      gameState.winner === 'draw'
        ? 'EMPATE — Batalha Encerrada!'
        : `${labelFor(gameState.winner)} VENCEU A ARENA!`;
  } else if (aiBusy) {
    statusFrameClass += ' thinking';
    ribbonText = 'IA CALCULANDO JOGADA...';
  } else if (hintMove) {
    statusFrameClass += ' thinking';
    ribbonText = `DICA REAL: ${formatMoveNotation(hintMove)}`;
  } else if (stepIndex > 0) {
    statusFrameClass += ' alert';
    ribbonText = 'CONTINUE A CAPTURA OBRIGATÓRIA!';
  } else if (mustCapture) {
    statusFrameClass += ' alert';
    ribbonText =
      gameState.variant === VARIANT_BRAZILIAN && maxCaptureCount > 1
        ? `CAPTURA OBRIGATÓRIA! MAIORIA: ${maxCaptureCount} PEÇAS`
        : 'CAPTURA OBRIGATÓRIA DISPONÍVEL!';
  } else if (settings.mode === 'pvp') {
    ribbonText = `VEZ DAS ${gameState.turn === WHITE ? 'BRANCAS' : 'PRETAS'} — Escolha uma Peça!`;
  }

  return (
    <>
      <div className="arena-backdrop" aria-hidden="true">
        <img
          src={`${basePath}/images/arena-bg.jpg`}
          alt=""
          className="arena-bg-image"
        />
        <div className="arena-vignette" />
      </div>

      {updateReady && (
        <div className="update-toast" role="status">
          <span>Nova versão disponível</span>
          <button
            type="button"
            onClick={() => {
              if (waitingWorkerRef.current) {
                waitingWorkerRef.current.postMessage({ type: 'SKIP_WAITING' });
              } else {
                window.location.reload();
              }
            }}
          >
            Atualizar
          </button>
        </div>
      )}

      {screen === 'hub' ? (
        <ArenaHub
          progression={progression}
          onUpdateProgression={setProgression}
          tab={hubTab}
          onTabChange={setHubTab}
          mode={settings.mode}
          difficulty={settings.difficulty}
          hasSavedMatch={hasSavedMatch}
          onChangeModeAndDiff={(mode, diff) => {
            setSettings((p) => ({ ...p, mode, difficulty: diff }));
            setDraftSettings((p) => ({ ...p, mode, difficulty: diff }));
          }}
          onStartBattle={handleStartFromHub}
          onOpenSettings={() => {
            setDraftSettings(settings);
            setActiveModal('settings');
          }}
          onOpenRules={() => setActiveModal('rules')}
          showInstallBtn={showInstallBtn}
          onInstallApp={handleInstall}
          isOffline={isOffline}
        />
      ) : (
        <main className="app-shell">
        <header className="topbar">
          <div className="brand">
            <div className="clash-shield-logo" aria-hidden="true">
              <Crown size={20} strokeWidth={2.5} fill="#fde047" />
            </div>
            <div className="brand-text">
              <span className="brand-title">KING CHECKERS</span>
              <span className="brand-subtitle">
                <span>
                  {activeArenaObj.name} •{' '}
                  {gameState.variant === VARIANT_BRAZILIAN ? 'Brasileiras 8×8' : 'Clássicas 8×8'}
                </span>
                {isOffline && <span className="offline-badge">OFFLINE</span>}
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="wood-icon-btn"
              aria-label="Alternar som"
              title="Som"
              onClick={() => setSettings((p) => ({ ...p, sound: !p.sound }))}
            >
              {settings.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              type="button"
              className="wood-icon-btn"
              aria-label="Pausar e voltar ao Menu"
              title="Voltar ao Menu"
              onClick={() => {
                cancelPendingAI();
                setScreen('hub');
              }}
            >
              <Home size={17} />
            </button>
          </div>
        </header>

        {/* Placa Unificada VS + Faixa de Turno Chanfrada */}
        <section className="vs-hud-wrap" aria-label="Placar da Batalha">
          <div className="vs-plaque-frame">
            <div className="vs-plaque">
              <div className="vs-side left">
                <div className={`vs-avatar-wrap ${topTurn ? 'active' : ''}`}>
                  {topColor === BLACK ? <VikingAvatarIcon /> : <PlayerShieldAvatarIcon />}
                  <span className={`vs-status-dot ${topTurn ? 'turn' : ''}`} />
                </div>
                <div className="vs-meta">
                  <span className="vs-name">{labelFor(topColor)}</span>
                  <span className="vs-pieces">
                    {topPieces} Peças
                    {topCaptured > 0 && <span className="cap-plus"> +{topCaptured}</span>}
                  </span>
                </div>
              </div>

              <div className="vs-center" aria-hidden="true">
                <span className="vs-letters">VS</span>
                <Swords size={18} color="#fde047" strokeWidth={2.4} />
              </div>

              <div className="vs-side right">
                <div className="vs-meta">
                  <span className="vs-name">{labelFor(bottomColor)}</span>
                  <span className="vs-pieces">
                    {bottomPieces} Peças{' '}
                    <span className="cap-plus">+{bottomCaptured}</span>
                  </span>
                </div>
                <div className={`vs-avatar-wrap ${bottomTurn ? 'active' : ''}`}>
                  {bottomColor === WHITE ? <PlayerShieldAvatarIcon /> : <VikingAvatarIcon />}
                  <span className={`vs-status-dot ${bottomTurn ? 'turn' : ''}`} />
                </div>
              </div>
            </div>
          </div>

          <div className={statusFrameClass} role="status" aria-live="polite">
            <div className="vs-status-pill">
              <span>{ribbonText}</span>
            </div>
          </div>
        </section>

        {/* Mesa da Arena Real com 4 Bordas de Pedra & Ouro e Profundidade 3D */}
        <section className="board-stage" aria-label="Tabuleiro da Arena Real">
          <div
            className={`board-table-3d ${settings.depth3d ? '' : 'flat-mode'} ${
              isFlipped ? 'flipped' : ''
            }`}
          >
            <div className="arena-board-frame">
              <span className="corner-cap tl" aria-hidden="true">×</span>
              <span className="corner-cap tr" aria-hidden="true">×</span>
              <span className="corner-cap bl" aria-hidden="true">×</span>
              <span className="corner-cap br" aria-hidden="true">×</span>

              {settings.coords && (
                <>
                  <div className="coords-strip-h top" aria-hidden="true">
                    {FILES.map((fl) => (
                      <span
                        key={`t-${fl}`}
                        className={`coord-tile ${fl === 'D' || fl === 'E' ? 'gold-accent' : ''}`}
                      >
                        {fl}
                      </span>
                    ))}
                  </div>
                  <div className="coords-strip-h bottom" aria-hidden="true">
                    {FILES.map((fl) => (
                      <span
                        key={`b-${fl}`}
                        className={`coord-tile ${fl === 'D' || fl === 'E' ? 'gold-accent' : ''}`}
                      >
                        {fl}
                      </span>
                    ))}
                  </div>
                  <div className="coords-strip-v left" aria-hidden="true">
                    {RANKS.map((rk) => (
                      <span
                        key={`l-${rk}`}
                        className={`coord-tile ${rk === '4' || rk === '5' ? 'gold-accent' : ''}`}
                      >
                        {rk}
                      </span>
                    ))}
                  </div>
                  <div className="coords-strip-v right" aria-hidden="true">
                    {RANKS.map((rk) => (
                      <span
                        key={`r-${rk}`}
                        className={`coord-tile ${rk === '4' || rk === '5' ? 'gold-accent' : ''}`}
                      >
                        {rk}
                      </span>
                    ))}
                  </div>
                </>
              )}

              <div className="board-well">
                <div
                  className={`board-grid piece-style-${progression.selectedPieceStyle}`}
                  role="grid"
                  aria-label="Tabuleiro 8 por 8"
                >
                  {Array.from({ length: 64 }, (_, idx) => {
                    const r = Math.floor(idx / 8);
                    const c = idx % 8;
                    const key = `${r},${c}`;
                    const dark = isDarkSquare(r, c);

                    const isLast =
                      gameState.lastMove &&
                      ((gameState.lastMove.from[0] === r && gameState.lastMove.from[1] === c) ||
                        (gameState.lastMove.to[0] === r && gameState.lastMove.to[1] === c));

                    const isSelected = Boolean(
                      (virtualPiecePos && virtualPiecePos[0] === r && virtualPiecePos[1] === c) ||
                        (!virtualPiecePos &&
                          selectedOrigin &&
                          selectedOrigin[0] === r &&
                          selectedOrigin[1] === c)
                    );

                    const isHint =
                      hintMove &&
                      ((hintMove.from[0] === r && hintMove.from[1] === c) ||
                        (hintMove.steps[0][0] === r && hintMove.steps[0][1] === c) ||
                        (hintMove.to[0] === r && hintMove.to[1] === c));

                    let pieceHere = gameState.board[r][c];
                    if (virtualPiecePos && selectedOrigin) {
                      if (r === selectedOrigin[0] && c === selectedOrigin[1]) pieceHere = null;
                      else if (r === virtualPiecePos[0] && c === virtualPiecePos[1]) {
                        pieceHere = gameState.board[selectedOrigin[0]][selectedOrigin[1]];
                      }
                    }

                    const hasTarget = validTargets.has(key);
                    const isCaptureTarget = validTargets.get(key) === true;

                    return (
                      <button
                        key={key}
                        type="button"
                        data-r={r}
                        data-c={c}
                        aria-label={`Casa ${FILES[c]}${8 - r}`}
                        onClick={() => handleSquareTap(r, c)}
                        className={[
                          'square',
                          dark ? 'dark' : 'light',
                          isLast ? 'last-move' : '',
                          isSelected ? 'selected' : '',
                          isHint ? 'hint-square' : '',
                          isCaptureTarget ? 'valid-capture' : '',
                          !hasTarget && trailDots.has(key) ? 'trail-dot' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {isSelected && <div className="select-aura" />}
                        {pieceHere && (
                          <div
                            className={[
                              'piece',
                              isWhite(pieceHere) ? 'white' : 'black',
                              isSelected ? 'selected' : '',
                              mandatoryPieces.has(key) && !selectedOrigin ? 'must-capture' : '',
                              ghostCaptured.has(key) ? 'ghost-captured' : '',
                              gameState.lastMove &&
                              gameState.lastMove.to[0] === r &&
                              gameState.lastMove.to[1] === c &&
                              !selectedOrigin
                                ? 'just-moved'
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {isWhite(pieceHere) ? (
                              <WhiteShieldEmblem isKing={isKing(pieceHere)} />
                            ) : (
                              <BlackCrestEmblem isKing={isKing(pieceHere)} />
                            )}
                          </div>
                        )}
                        {hasTarget && <div className="move-dot" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="bottom-dock">
          <nav className="action-bar three-cols" aria-label="Ações da Arena">
            <button type="button" className="clash-btn blue" onClick={() => startNewGame()}>
              <span className="clash-btn-inner">
                <DockNovoIcon />
                <span>Novo</span>
              </span>
            </button>
            <button
              type="button"
              className="clash-btn amber"
              disabled={
                Boolean(gameState.winner) ||
                !isHumanTurn ||
                aiBusy ||
                hintBusy ||
                (settings.limitHints && hintsLeft <= 0)
              }
              onClick={handleHint}
            >
              <span className="clash-btn-inner">
                {settings.limitHints && (
                  <span className="hint-count-badge">{hintsLeft}</span>
                )}
                <DockDicaIcon />
                <span>{hintBusy ? 'Analisando' : 'Dica'}</span>
              </span>
            </button>
            <button
              type="button"
              className="clash-btn crimson"
              onClick={() => setActiveModal('confirm_exit')}
            >
              <span className="clash-btn-inner">
                <DockEncerrarIcon />
                <span>Encerrar</span>
              </span>
            </button>
          </nav>
        </div>
      </main>
      )}

      {/* Modal: Configurações */}
      {activeModal === 'settings' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}
        >
          <div className="modal-sheet">
            <div className="sheet-header">
              <h2 className="sheet-title">Configurar Arena</h2>
              <button
                type="button"
                className="close-btn"
                aria-label="Fechar"
                onClick={() => setActiveModal(null)}
              >
                &times;
              </button>
            </div>

            <div className="setting-group">
              <span className="setting-label">Modo de Batalha</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${draftSettings.mode === 'ai' ? 'active' : ''}`}
                  onClick={() => setDraftSettings((p) => ({ ...p, mode: 'ai' }))}
                >
                  Contra IA
                </button>
                <button
                  type="button"
                  className={`seg-btn ${draftSettings.mode === 'pvp' ? 'active' : ''}`}
                  onClick={() => setDraftSettings((p) => ({ ...p, mode: 'pvp' }))}
                >
                  2 Jogadores
                </button>
              </div>
            </div>

            {draftSettings.mode === 'ai' && (
              <>
                <div className="setting-group">
                  <span className="setting-label">Dificuldade da IA</span>
                  <div className="segmented">
                    {(['easy', 'medium', 'hard'] as Difficulty[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        className={`seg-btn ${draftSettings.difficulty === lvl ? 'active' : ''}`}
                        onClick={() => setDraftSettings((p) => ({ ...p, difficulty: lvl }))}
                      >
                        {diffLabels[lvl]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="setting-group">
                  <span className="setting-label">Seu Exército</span>
                  <div className="segmented">
                    <button
                      type="button"
                      className={`seg-btn ${draftSettings.humanColor === WHITE ? 'active' : ''}`}
                      onClick={() => setDraftSettings((p) => ({ ...p, humanColor: WHITE }))}
                    >
                      Brancas (1º)
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${draftSettings.humanColor === BLACK ? 'active' : ''}`}
                      onClick={() => setDraftSettings((p) => ({ ...p, humanColor: BLACK }))}
                    >
                      Pretas (2º)
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="setting-group">
              <span className="setting-label">Regras da Arena</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${
                    draftSettings.variant === VARIANT_BRAZILIAN ? 'active' : ''
                  }`}
                  onClick={() => setDraftSettings((p) => ({ ...p, variant: VARIANT_BRAZILIAN }))}
                >
                  Brasileiras
                </button>
                <button
                  type="button"
                  className={`seg-btn ${
                    draftSettings.variant === VARIANT_CLASSIC ? 'active' : ''
                  }`}
                  onClick={() => setDraftSettings((p) => ({ ...p, variant: VARIANT_CLASSIC }))}
                >
                  Clássicas
                </button>
              </div>
            </div>

            <div className="setting-group">
              <span className="setting-label">Cenário &amp; Tema</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${draftSettings.theme === 'arena' ? 'active' : ''}`}
                  onClick={() => {
                    setDraftSettings((p) => ({ ...p, theme: 'arena' }));
                    setSettings((p) => ({ ...p, theme: 'arena' }));
                  }}
                >
                  Arena Real
                </button>
                <button
                  type="button"
                  className={`seg-btn ${draftSettings.theme === 'navy' ? 'active' : ''}`}
                  onClick={() => {
                    setDraftSettings((p) => ({ ...p, theme: 'navy' }));
                    setSettings((p) => ({ ...p, theme: 'navy' }));
                  }}
                >
                  Azul Marinho
                </button>
                <button
                  type="button"
                  className={`seg-btn ${draftSettings.theme === 'wood' ? 'active' : ''}`}
                  onClick={() => {
                    setDraftSettings((p) => ({ ...p, theme: 'wood' }));
                    setSettings((p) => ({ ...p, theme: 'wood' }));
                  }}
                >
                  Madeira
                </button>
              </div>
            </div>

            <div className="setting-group">
              <span className="setting-label">Preferências</span>
              <div className="toggle-list">
                <label className="toggle-row">
                  <span>Profundidade 3D da mesa</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.depth3d}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, depth3d: val }));
                        setSettings((p) => ({ ...p, depth3d: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
                <label className="toggle-row">
                  <span>Efeitos Sonoros</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.sound}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, sound: val }));
                        setSettings((p) => ({ ...p, sound: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
                <label className="toggle-row">
                  <span>Vibração Tátil</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.haptics}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, haptics: val }));
                        setSettings((p) => ({ ...p, haptics: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
                <label className="toggle-row">
                  <span>Coordenadas (A–H, 1–8)</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.coords}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, coords: val }));
                        setSettings((p) => ({ ...p, coords: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
                <label className="toggle-row">
                  <span>Limitar dicas (3 por partida)</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.limitHints}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, limitHints: val }));
                        setSettings((p) => ({ ...p, limitHints: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
                <label className="toggle-row">
                  <span>Girar mesa no modo 2P</span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={draftSettings.autoFlip}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setDraftSettings((p) => ({ ...p, autoFlip: val }));
                        setSettings((p) => ({ ...p, autoFlip: val }));
                      }}
                    />
                    <span className="slider" />
                  </span>
                </label>
              </div>
            </div>

            <button type="button" className="btn-full" onClick={() => startNewGame(draftSettings)}>
              {screen === 'hub' ? 'Salvar Configurações' : 'Iniciar Batalha'}
            </button>
            {screen === 'game' && (
              <button
                type="button"
                className="btn-full secondary"
                onClick={() => {
                  setActiveModal(null);
                  cancelPendingAI();
                  setScreen('hub');
                }}
              >
                Voltar ao Menu Principal
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal: Confirmar Encerrar Partida */}
      {activeModal === 'confirm_exit' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}
        >
          <div className="modal-sheet">
            <div className="sheet-header">
              <h2 className="sheet-title">Encerrar Partida?</h2>
              <button
                type="button"
                className="close-btn"
                aria-label="Fechar"
                onClick={() => setActiveModal(null)}
              >
                &times;
              </button>
            </div>
            <p className="result-reason" style={{ marginBottom: 14 }}>
              A partida atual será finalizada e você voltará ao Menu Principal.
            </p>
            <button type="button" className="btn-full danger" onClick={handleEndMatchToMenu}>
              Encerrar e Voltar ao Menu
            </button>
            <button
              type="button"
              className="btn-full secondary"
              onClick={() => setActiveModal(null)}
            >
              Continuar Jogando
            </button>
          </div>
        </div>
      )}

      {/* Modal: Regras */}
      {activeModal === 'rules' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}
        >
          <div className="modal-sheet">
            <div className="sheet-header">
              <h2 className="sheet-title">Regras da Arena Real</h2>
              <button
                type="button"
                className="close-btn"
                aria-label="Fechar"
                onClick={() => setActiveModal(null)}
              >
                &times;
              </button>
            </div>
            <ul className="rules-list">
              <li>
                <strong>Damas Brasileiras (Padrão):</strong> tabuleiro 8×8 com 12 peças por exército.
                Escudos andam 1 casa para frente e <strong>capturam para frente e para trás</strong>.
              </li>
              <li>
                <strong>Captura Obrigatória &amp; Lei da Maioria:</strong> havendo captura, ela é
                obrigatória. Havendo mais de um caminho, vence o que <strong>captura mais peças</strong>.
              </li>
              <li>
                <strong>Rei / Dama Voadora:</strong> ao parar na última linha, a peça ganha coroa/elmo
                real e move e captura a qualquer distância na diagonal.
              </li>
              <li>
                <strong>Damas Clássicas (Opcional):</strong> peças capturam apenas para frente e a Dama
                anda 1 casa por vez.
              </li>
              <li>
                <strong>Empate:</strong> 20 lances de Damas sem captura nem avanço, ou repetição 3×.
              </li>
            </ul>
            <button type="button" className="btn-full" onClick={() => setActiveModal(null)}>
              Voltar à Arena
            </button>
          </div>
        </div>
      )}

      {/* Modal: Fim de Jogo */}
      {activeModal === 'gameover' && gameState.winner && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}
        >
          <div className="modal-sheet">
            <div className="result-hero">
              <div className="result-emoji">
                {gameState.winner === 'draw'
                  ? '🤝'
                  : settings.mode === 'ai'
                  ? gameState.winner === settings.humanColor
                    ? '👑'
                    : '⚔️'
                  : '👑'}
              </div>
              <h2 className="result-title">
                {gameState.winner === 'draw'
                  ? 'Empate!'
                  : settings.mode === 'ai'
                  ? gameState.winner === settings.humanColor
                    ? 'Vitória na Arena!'
                    : 'A IA Venceu!'
                  : gameState.winner === WHITE
                  ? 'Brancas Venceram!'
                  : 'Pretas Venceram!'}
              </h2>
              <p className="result-reason">
                {gameState.endReason === 'twenty_moves'
                  ? '20 lances consecutivos sem captura ou avanço.'
                  : gameState.endReason === 'repetition'
                  ? 'Mesma posição repetida 3 vezes.'
                  : gameState.endReason === 'no_pieces'
                  ? 'Todas as peças inimigas foram derrotadas.'
                  : 'O oponente ficou sem movimentos válidos.'}
              </p>
            </div>
            <div className="stats-grid">
              <div className="stat-box">
                <div className="stat-value">{gameState.ply}</div>
                <div className="stat-label">Lances</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">{counts.w}</div>
                <div className="stat-label">Brancas</div>
              </div>
              <div className="stat-box">
                <div className="stat-value">{counts.b}</div>
                <div className="stat-label">Pretas</div>
              </div>
            </div>
            {matchRewards && (
              <div className="rewards-banner">
                <span>
                  {matchRewards.deltaTrophies > 0
                    ? `+${matchRewards.deltaTrophies}`
                    : matchRewards.deltaTrophies}{' '}
                  🏆
                </span>
                <span>+{matchRewards.deltaGold} 🪙</span>
                {matchRewards.deltaGems > 0 && <span>+{matchRewards.deltaGems} 💎</span>}

                {matchRewards.winStreak > 0 && settings.mode === 'ai' && (
                  <div className="streak-notice">
                    🔥 Sequência: {matchRewards.winStreak} vitória(s)
                    {matchRewards.streakBonus > 0 ? ` (+${matchRewards.streakBonus} 🏆 bônus!)` : ''}
                  </div>
                )}

                {matchRewards.shieldUsed && (
                  <div className="shield-notice">
                    🛡️{' '}
                    {matchRewards.shieldPreventedDemotion
                      ? 'Escudo da Arena impediu sua queda de divisão!'
                      : 'Escudo da Arena ativado na derrota.'}{' '}
                    ({matchRewards.shieldRemaining} restante
                    {matchRewards.shieldRemaining === 1 ? '' : 's'})
                  </div>
                )}

                {matchRewards.promotedArenaName && (
                  <div className="promotion-banner">
                    🎉 Promovido para {matchRewards.promotedArenaName}! Escudo de 2 derrotas e +1
                    Baú no Cofre!
                  </div>
                )}
              </div>
            )}

            {progression.pendingChests > 0 && (
              <button
                type="button"
                className="btn-full gold"
                onClick={() => {
                  setActiveModal(null);
                  setHubTab('vault');
                  setScreen('hub');
                }}
              >
                Abrir Cofre ({progression.pendingChests} Baú
                {progression.pendingChests > 1 ? 's' : ''})
              </button>
            )}
            <button type="button" className="btn-full" onClick={() => startNewGame()}>
              Jogar Novamente
            </button>
            <button
              type="button"
              className="btn-full secondary"
              onClick={() => {
                setActiveModal(null);
                setHubTab('arenas');
                setScreen('hub');
              }}
            >
              Voltar ao Menu
            </button>
          </div>
        </div>
      )}

      {/* Modal: Instalar */}
      {activeModal === 'ios' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveModal(null)}
        >
          <div className="modal-sheet">
            <div className="sheet-header">
              <h2 className="sheet-title">Instalar no Celular</h2>
              <button
                type="button"
                className="close-btn"
                aria-label="Fechar"
                onClick={() => setActiveModal(null)}
              >
                &times;
              </button>
            </div>
            <ul className="rules-list">
              <li>
                <strong>iPhone / iPad (Safari):</strong> toque em <strong>Compartilhar</strong> e
                escolha <strong>&quot;Adicionar à Tela de Início&quot;</strong>.
              </li>
              <li>
                <strong>Android (Chrome):</strong> abra o menu <strong>⋮</strong> e toque em{' '}
                <strong>&quot;Instalar aplicativo&quot;</strong>.
              </li>
              <li>
                Funciona em tela cheia e <strong>100% offline</strong>!
              </li>
            </ul>
            <button type="button" className="btn-full" onClick={() => setActiveModal(null)}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
