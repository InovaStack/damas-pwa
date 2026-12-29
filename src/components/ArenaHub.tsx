'use client';

import React, { useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronUp,
  Coins,
  Crown,
  Download,
  Flame,
  Gem,
  HelpCircle,
  Lock,
  Play,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Vault,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ARENAS_CONFIG,
  JOURNEY_NODES,
  SHOP_ITEMS,
  claimJourneyReward,
  getArenaByNumber,
  getNextArena,
  getPlayerLevel,
  openVaultChest,
  purchaseShopItem,
  type ArenaId,
  type AvatarId,
  type PlayerProgression,
} from '../lib/progression.ts';
import type { Difficulty } from '../lib/ai.ts';
import { sound } from '../lib/sound.ts';
import {
  ArenaEmblemIcon,
  BlackCrestEmblem,
  HubTabProfileIcon,
  HubTabShopIcon,
  HubTabVaultIcon,
  PlayerShieldAvatarIcon,
  VikingAvatarIcon,
  WhiteShieldEmblem,
} from './ArenaPieces.tsx';

export type HubTab = 'arenas' | 'journey' | 'shop' | 'vault' | 'profile';

interface ArenaHubProps {
  progression: PlayerProgression;
  onUpdateProgression: (next: PlayerProgression) => void;
  tab: HubTab;
  onTabChange: (tab: HubTab) => void;
  mode: 'ai' | 'pvp';
  difficulty: Difficulty;
  hasSavedMatch: boolean;
  onChangeModeAndDiff: (mode: 'ai' | 'pvp', difficulty: Difficulty) => void;
  onStartBattle: (resumeSaved: boolean) => void;
  onOpenSettings: () => void;
  onOpenRules: () => void;
  showInstallBtn: boolean;
  onInstallApp: () => void;
  isOffline: boolean;
}

function AvatarBadge({ avatarId }: { avatarId: AvatarId }) {
  if (avatarId === 'viking') return <VikingAvatarIcon />;
  if (avatarId === 'crown') {
    return (
      <div className="hub-avatar-fallback crown">
        <Crown size={18} fill="#fde047" color="#78350f" />
      </div>
    );
  }
  if (avatarId === 'swords') {
    return (
      <div className="hub-avatar-fallback swords">
        <Swords size={18} color="#fde047" />
      </div>
    );
  }
  return <PlayerShieldAvatarIcon />;
}

export default function ArenaHub({
  progression,
  onUpdateProgression,
  tab,
  onTabChange,
  mode,
  difficulty,
  hasSavedMatch,
  onChangeModeAndDiff,
  onStartBattle,
  onOpenSettings,
  onOpenRules,
  showInstallBtn,
  onInstallApp,
  isOffline,
}: ArenaHubProps) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(progression.playerName);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600);
  };

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const level = getPlayerLevel(progression.trophies, progression.stats.wins);
  const activeArena =
    ARENAS_CONFIG.find((a) => a.id === progression.selectedArena) ||
    getArenaByNumber(progression.currentArenaId);
  const currentRankedArena = getArenaByNumber(progression.currentArenaId);
  const nextArena = getNextArena(progression.currentArenaId);

  const floorTrophies = currentRankedArena.minTrophies;
  const nextCutTrophies = nextArena ? nextArena.minTrophies : currentRankedArena.minTrophies;
  const trophyProgressPct = nextArena
    ? Math.min(
        100,
        Math.max(
          0,
          ((progression.trophies - floorTrophies) / Math.max(1, nextCutTrophies - floorTrophies)) *
            100
        )
      )
    : 100;

  const claimableJourneyCount = JOURNEY_NODES.filter(
    (n) =>
      progression.trophies >= n.trophies &&
      !progression.claimedJourneyIds.includes(n.id) &&
      !progression.claimedJourneyMilestones.includes(n.trophies)
  ).length;

  const handleSelectArena = (arenaId: ArenaId, minTrophies: number) => {
    if (progression.trophies < minTrophies) {
      sound.playInvalid();
      showToast(`Desbloqueia com ${minTrophies} troféus!`);
      return;
    }
    sound.vibrate(10);
    onUpdateProgression({ ...progression, selectedArena: arenaId });
    showToast(`Arena selecionada!`);
  };

  const handleClaimJourney = (nodeId: string) => {
    const res = claimJourneyReward(progression, nodeId);
    if (!res) return;
    sound.playKing();
    onUpdateProgression(res.next);
    showToast(`Resgatado: ${res.rewardText}`);
  };

  const handleBuyOrEquip = (itemId: string) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    if (
      item.category === 'piece' &&
      item.pieceStyleId &&
      progression.unlockedPieceStyles.includes(item.pieceStyleId)
    ) {
      sound.vibrate(10);
      onUpdateProgression({ ...progression, selectedPieceStyle: item.pieceStyleId });
      showToast(`${item.name} equipado!`);
      return;
    }
    if (
      item.category === 'avatar' &&
      item.avatarId &&
      progression.unlockedAvatars.includes(item.avatarId)
    ) {
      sound.vibrate(10);
      onUpdateProgression({ ...progression, avatarId: item.avatarId });
      showToast(`Avatar ${item.name} equipado!`);
      return;
    }

    const res = purchaseShopItem(progression, itemId);
    if (!res) {
      sound.playInvalid();
      showToast(item.currency === 'gold' ? 'Ouro insuficiente!' : 'Gemas insuficientes!');
      return;
    }
    sound.playWin();
    onUpdateProgression(res.next);
    showToast(res.message);
  };

  const handleOpenChest = (chestId: string) => {
    const res = openVaultChest(progression, chestId);
    if (!res) {
      sound.playInvalid();
      showToast('Baú bloqueado — vença partidas para liberar!');
      return;
    }
    sound.playWin();
    onUpdateProgression(res.next);
    showToast(`Baú aberto: +${res.gold} Ouro e +${res.gems} Gemas!`);
  };

  const handleSaveName = () => {
    const clean = editingName.trim().slice(0, 18) || 'Comandante';
    setEditingName(clean);
    onUpdateProgression({ ...progression, playerName: clean });
    sound.vibrate(10);
    showToast('Nome atualizado!');
  };

  return (
    <div className="hub-shell">
      {toastMsg && (
        <div className="hub-toast" role="status">
          <Sparkles size={14} color="#fde047" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header do Menu de Acesso */}
      <header className="hub-topbar">
        <div className="brand">
          <div className="clash-shield-logo" aria-hidden="true">
            <Crown size={20} strokeWidth={2.5} fill="#fde047" />
          </div>
          <div className="brand-text">
            <span className="brand-title">KING CHECKERS</span>
            <span className="brand-subtitle">
              <span>Nv. {level} • {activeArena.name}</span>
              {isOffline && <span className="offline-badge">OFFLINE</span>}
            </span>
          </div>
        </div>

        <div className="hub-currencies">
          <div className="currency-pill gold" title="Moedas de Ouro">
            <Coins size={13} color="#fde047" />
            <span>{progression.gold}</span>
          </div>
          <div className="currency-pill gems" title="Gemas Reais">
            <Gem size={13} color="#38bdf8" />
            <span>{progression.gems}</span>
          </div>
          <button
            type="button"
            className="wood-icon-btn"
            aria-label="Configurações"
            onClick={onOpenSettings}
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {/* Conteúdo rolável da aba selecionada */}
      <div className="hub-scroll">
        {tab === 'arenas' && (
          <div className="lobby-flow">
            {/* B. Seção Hero — Arena Atual (~65%-70% da viewport) */}
            <section className="hero-arena-section" aria-label="Arena Atual">
              <img
                src={`${basePath}/images/arena-hero-aerial.jpg`}
                alt=""
                aria-hidden="true"
                className="hero-aerial-bg"
              />
              <div className="hero-aerial-vignette" aria-hidden="true" />

              {/* Banner Superior da Arena + Troféus + Atalho Regras */}
              <div className="hero-top-row">
                {showInstallBtn ? (
                  <button
                    type="button"
                    className="hero-corner-btn install"
                    onClick={onInstallApp}
                    title="Instalar aplicativo"
                  >
                    <Download size={14} />
                    <span>App</span>
                  </button>
                ) : (
                  <span className="hero-corner-spacer" />
                )}

                <div className="hero-top-banner">
                  <div className="hero-arena-plaque-frame">
                    <div className="hero-arena-plaque">
                      ARENA {activeArena.number} • {activeArena.name.toUpperCase()}
                    </div>
                  </div>
                  <div className="hero-trophy-pill">
                    <Trophy size={13} color="#fde047" />
                    <span>{progression.trophies} Troféus</span>
                    {progression.demotionShieldRemaining > 0 && (
                      <span className="hero-shield-tag" title="Escudo contra rebaixamento">
                        <Shield size={11} color="#38bdf8" /> {progression.demotionShieldRemaining}
                      </span>
                    )}
                  </div>
                  <div className="hero-trophy-progress-wrap" aria-label="Progresso de troféus">
                    <div className="hero-trophy-bar">
                      <div
                        className="hero-trophy-bar-fill"
                        style={{ width: `${trophyProgressPct}%` }}
                      />
                    </div>
                    <span className="hero-trophy-bar-label">
                      {nextArena
                        ? `${progression.trophies} / ${nextCutTrophies}`
                        : `${progression.trophies} 🏆 Máx.`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="hero-corner-btn"
                  aria-label="Regras da Arena"
                  title="Como Jogar / Regras"
                  onClick={onOpenRules}
                >
                  <HelpCircle size={16} />
                </button>
              </div>

              {/* Controles sobre a base da Arena */}
              <div className="hero-bottom-controls">
                <div className="hero-mode-bar" role="group" aria-label="Modo e dificuldade">
                  {(['easy', 'medium', 'hard'] as Difficulty[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`hero-mode-pill ${
                        mode === 'ai' && difficulty === lvl ? 'active' : ''
                      }`}
                      onClick={() => onChangeModeAndDiff('ai', lvl)}
                    >
                      {lvl === 'easy' ? 'IA Fácil' : lvl === 'medium' ? 'IA Médio' : 'IA Difícil'}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`hero-mode-pill ${mode === 'pvp' ? 'active' : ''}`}
                    onClick={() => onChangeModeAndDiff('pvp', difficulty)}
                  >
                    2 Jogadores
                  </button>
                </div>

                <button
                  type="button"
                  className="hero-battle-cta"
                  onClick={() => onStartBattle(false)}
                >
                  <Swords size={20} color="#e2e8f0" strokeWidth={2.3} />
                  <span>BATALHAR</span>
                  <Swords size={20} color="#e2e8f0" strokeWidth={2.3} />
                </button>

                {hasSavedMatch && (
                  <button
                    type="button"
                    className="hero-resume-pill"
                    onClick={() => onStartBattle(true)}
                  >
                    <Play size={13} fill="currentColor" />
                    <span>Continuar partida em andamento</span>
                  </button>
                )}
              </div>
            </section>

            {/* C. Indicador de Rolagem */}
            <button
              type="button"
              className="scroll-cue-btn"
              onClick={() =>
                mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              <ChevronUp size={18} color="#f5c542" strokeWidth={2.8} />
              <span>ARRASTE PARA VER MAIS ARENAS</span>
              <span>DESLIZE PARA VER O MAPA</span>
            </button>

            {/* D. Seção Inferior — Mapa Vertical das Arenas */}
            <section
              ref={mapSectionRef}
              className="vertical-map-section"
              aria-label="Mapa das Arenas"
            >
              <img
                src={`${basePath}/images/arena-map-bg.jpg`}
                alt=""
                aria-hidden="true"
                className="vertical-map-bg"
              />
              <div className="vertical-map-fade" aria-hidden="true" />

              <div className="vertical-map-inner">
                <div className="vertical-map-header">
                  <span>MAPA DAS ARENAS</span>
                  <span className="hub-pill-tag">Máx: Arena {progression.highestArenaId}</span>
                </div>

                <div className="vertical-trail-wrap">
                  <svg
                    className="vertical-trail-svg"
                    viewBox="0 0 320 460"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 115 24 C 235 65, 235 110, 195 130 C 110 175, 85 215, 130 245 C 235 290, 235 335, 185 365 C 125 395, 105 425, 125 445"
                      fill="none"
                      stroke="rgba(245, 197, 66, 0.78)"
                      strokeWidth="4.5"
                      strokeDasharray="9 8"
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="vertical-arena-list">
                    {ARENAS_CONFIG.map((arena, idx) => {
                      const unlocked = progression.trophies >= arena.minTrophies;
                      const isCurrent = arena.number === progression.currentArenaId;
                      const isHighest = arena.number === progression.highestArenaId;
                      const isSelected = arena.id === progression.selectedArena;
                      const alignRight = idx % 2 === 1;
                      return (
                        <button
                          key={arena.id}
                          type="button"
                          onClick={() => handleSelectArena(arena.id, arena.minTrophies)}
                          className={`map-arena-card ${alignRight ? 'right' : 'left'} ${
                            unlocked ? 'unlocked' : 'locked'
                          } ${isSelected ? 'selected' : ''}`}
                        >
                          <div className="map-arena-emblem">
                            <ArenaEmblemIcon arenaId={arena.id} />
                            {!unlocked && (
                              <span className="node-lock">
                                <Lock size={12} />
                              </span>
                            )}
                          </div>
                          <div className="map-arena-meta">
                            <div className="map-arena-top-tags">
                              <span className="map-arena-num">ARENA {arena.number}</span>
                              {isCurrent && <span className="map-badge current">Atual</span>}
                              {isHighest && (
                                <span className="map-badge highest">Máx. Alcançada</span>
                              )}
                            </div>
                            <strong className="map-arena-name">
                              {arena.name.toUpperCase()}
                            </strong>
                            <span className="map-arena-req">
                              {isSelected ? (
                                <span className="node-active-badge">✓ Em Uso no Tabuleiro</span>
                              ) : unlocked ? (
                                `${arena.minTrophies} Troféus • Toque para ativar`
                              ) : (
                                `🔒 ${arena.minTrophies} Troféus`
                              )}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'journey' && (
          <div className="hub-section">
            <div className="hub-card">
              <div className="hub-card-head">
                <h3>Jornada do Jogador</h3>
                <span className="hub-pill-tag">
                  <Trophy size={12} color="#fde047" /> {progression.trophies} / 600
                </span>
              </div>
              <div className="journey-progress-bar">
                <div
                  className="journey-progress-fill"
                  style={{ width: `${Math.min(100, (progression.trophies / 600) * 100)}%` }}
                />
              </div>

              <div className="journey-list">
                {JOURNEY_NODES.map((node) => {
                  const reached = progression.trophies >= node.trophies;
                  const claimed = progression.claimedJourneyIds.includes(node.id);
                  return (
                    <div
                      key={node.id}
                      className={`journey-row ${reached ? 'reached' : ''} ${
                        claimed ? 'claimed' : ''
                      }`}
                    >
                      <div className="journey-milestone">
                        <span>{node.trophies}</span>
                        <Trophy size={11} />
                      </div>
                      <div className="journey-info">
                        <strong>{node.title}</strong>
                        <span>{node.label}</span>
                      </div>
                      <div className="journey-action">
                        {claimed ? (
                          <span className="claimed-pill">
                            <Check size={13} /> Resgatado
                          </span>
                        ) : reached ? (
                          <button
                            type="button"
                            className="claim-btn"
                            onClick={() => handleClaimJourney(node.id)}
                          >
                            Resgatar
                          </button>
                        ) : (
                          <span className="locked-pill">
                            <Lock size={12} /> {node.trophies}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div className="hub-section">
            <div className="hub-card">
              <div className="hub-card-head">
                <h3>Loja do Gamer</h3>
                <span className="hub-pill-tag">Personalize sua Arena</span>
              </div>

              <div className="shop-grid">
                {SHOP_ITEMS.map((item) => {
                  const isPieceOwned =
                    item.category === 'piece' &&
                    item.pieceStyleId &&
                    progression.unlockedPieceStyles.includes(item.pieceStyleId);
                  const isPieceEquipped =
                    item.category === 'piece' &&
                    item.pieceStyleId === progression.selectedPieceStyle;
                  const isAvatarOwned =
                    item.category === 'avatar' &&
                    item.avatarId &&
                    progression.unlockedAvatars.includes(item.avatarId);
                  const isAvatarEquipped =
                    item.category === 'avatar' && item.avatarId === progression.avatarId;

                  const owned = Boolean(isPieceOwned || isAvatarOwned);
                  const equipped = Boolean(isPieceEquipped || isAvatarEquipped);

                  return (
                    <div key={item.id} className={`shop-card ${equipped ? 'equipped' : ''}`}>
                      <div className="shop-preview">
                        {item.category === 'piece' && (
                          <div className={`shop-piece-pair piece-style-${item.pieceStyleId}`}>
                            <div className="piece white mini">
                              <WhiteShieldEmblem isKing={false} />
                            </div>
                            <div className="piece black mini">
                              <BlackCrestEmblem isKing={true} />
                            </div>
                          </div>
                        )}
                        {item.category === 'avatar' && item.avatarId && (
                          <div className="shop-avatar-preview">
                            <AvatarBadge avatarId={item.avatarId} />
                          </div>
                        )}
                        {item.category === 'chest' && (
                          <div className="shop-chest-preview">
                            <Coins size={28} color="#fde047" />
                          </div>
                        )}
                      </div>

                      <div className="shop-meta">
                        <strong>{item.name}</strong>
                        <p>{item.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBuyOrEquip(item.id)}
                        className={`shop-btn ${
                          equipped ? 'equipped' : owned ? 'equip' : 'buy'
                        }`}
                      >
                        {equipped ? (
                          'Equipado'
                        ) : owned ? (
                          'Equipar'
                        ) : (
                          <>
                            {item.currency === 'gold' ? (
                              <Coins size={13} color="#fde047" />
                            ) : (
                              <Gem size={13} color="#38bdf8" />
                            )}
                            <span>{item.price}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'vault' && (
          <div className="hub-section">
            <div className="hub-card">
              <div className="hub-card-head">
                <h3>Cofre Real</h3>
                <span className="hub-pill-tag">
                  Baú de Vitórias: {progression.victoryChestProgress}/3
                </span>
              </div>

              <div className="victory-meter">
                {[0, 1, 2].map((slot) => (
                  <div
                    key={slot}
                    className={`victory-slot ${
                      slot < progression.victoryChestProgress ? 'filled' : ''
                    }`}
                  >
                    <Crown size={16} />
                  </div>
                ))}
              </div>

              <div className="vault-chests-grid">
                {progression.chests.map((chest) => (
                  <div
                    key={chest.id}
                    className={`vault-chest-card rarity-${chest.rarity} ${
                      chest.opened ? 'opened' : ''
                    }`}
                  >
                    <div className="chest-icon-box">
                      <Vault size={26} color="#fde047" />
                    </div>
                    <strong>{chest.name}</strong>
                    <span className="chest-loot">
                      {chest.goldMin}–{chest.goldMax} 🪙 • {chest.gemsMin}–{chest.gemsMax} 💎
                    </span>
                    <button
                      type="button"
                      disabled={chest.opened || !chest.unlocked}
                      onClick={() => handleOpenChest(chest.id)}
                      className={`shop-btn ${
                        chest.opened ? 'equipped' : chest.unlocked ? 'buy' : 'locked'
                      }`}
                    >
                      {chest.opened
                        ? 'Aberto'
                        : chest.unlocked
                        ? 'Abrir Baú'
                        : 'Vença p/ Liberar'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="hub-card">
              <div className="hub-card-head">
                <h3>Relíquias &amp; Conquistas</h3>
              </div>
              <div className="achievements-list">
                {ACHIEVEMENTS.map((ach) => {
                  const done = ach.check(progression);
                  return (
                    <div key={ach.id} className={`ach-row ${done ? 'done' : ''}`}>
                      <Award size={20} color={done ? '#fde047' : '#64748b'} />
                      <div className="ach-meta">
                        <strong>{ach.name}</strong>
                        <span>{ach.description}</span>
                      </div>
                      <span className="ach-status">{done ? '✓' : '—'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="hub-section">
            <div className="hub-card">
              <div className="profile-hero">
                <div className="profile-avatar-lg">
                  <AvatarBadge avatarId={progression.avatarId} />
                </div>
                <div className="profile-identity">
                  <span className="profile-title-badge">{progression.title}</span>
                  <div className="name-edit-row">
                    <input
                      type="text"
                      value={editingName}
                      maxLength={18}
                      aria-label="Nome do jogador"
                      onChange={(e) => setEditingName(e.target.value)}
                      className="name-input"
                    />
                    <button type="button" className="save-name-btn" onClick={handleSaveName}>
                      Salvar
                    </button>
                  </div>
                  <span className="profile-sub">
                    Nível {level} • {progression.trophies} Troféus (Recorde: {progression.highestTrophies})
                  </span>
                </div>
              </div>

              <div className="setting-label" style={{ marginTop: 12 }}>
                Avatar Equipado
              </div>
              <div className="avatar-picker">
                {(['shield', 'swords', 'viking', 'crown'] as AvatarId[]).map((av) => {
                  const unlocked = progression.unlockedAvatars.includes(av);
                  const active = progression.avatarId === av;
                  return (
                    <button
                      key={av}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onUpdateProgression({ ...progression, avatarId: av })}
                      className={`avatar-pick-btn ${active ? 'active' : ''}`}
                    >
                      <AvatarBadge avatarId={av} />
                      {!unlocked && (
                        <span className="pick-lock">
                          <Lock size={11} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="setting-label" style={{ marginTop: 14 }}>
                Estatísticas da Arena
              </div>
              <div className="stats-grid">
                <div className="stat-box">
                  <div className="stat-value">{progression.stats.matches}</div>
                  <div className="stat-label">Partidas</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{progression.stats.wins}</div>
                  <div className="stat-label">Vitórias</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{progression.stats.captures}</div>
                  <div className="stat-label">Capturas</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{progression.stats.kings}</div>
                  <div className="stat-label">Damas</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{progression.stats.draws}</div>
                  <div className="stat-label">Empates</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">
                    <Flame size={14} style={{ display: 'inline' }} /> {progression.stats.bestStreak}
                  </div>
                  <div className="stat-label">Seq. Máx</div>
                </div>
              </div>

              <button type="button" className="btn-full secondary" onClick={onOpenRules}>
                Regras e Como Jogar
              </button>
              <button type="button" className="btn-full secondary" onClick={onOpenSettings}>
                Abrir Configurações da Arena
              </button>
              {showInstallBtn && (
                <button type="button" className="btn-full" onClick={onInstallApp}>
                  Instalar Aplicativo (PWA Offline)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* E. Barra de Navegação Inferior Fixa (5 botões metálicos/madeira com borda dourada) */}
      <div className="bottom-dock">
        <nav className="action-bar" aria-label="Navegação do Menu">
          <button
            type="button"
            className={`clash-btn ${tab === 'arenas' ? 'blue' : 'walnut'}`}
            onClick={() => onTabChange('arenas')}
          >
            <span className="clash-btn-inner">
              <Swords size={21} color={tab === 'arenas' ? '#fef08a' : '#e2e8f0'} />
              <span>Arenas</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'journey' ? 'blue' : 'walnut'}`}
            onClick={() => onTabChange('journey')}
          >
            <span className="clash-btn-inner">
              {claimableJourneyCount > 0 && (
                <span className="dock-badge">{claimableJourneyCount}</span>
              )}
              <Trophy size={21} color="#fde047" />
              <span>Jornada</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'shop' ? 'blue' : 'walnut'}`}
            onClick={() => onTabChange('shop')}
          >
            <span className="clash-btn-inner">
              <HubTabShopIcon />
              <span>Loja</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'vault' ? 'blue' : 'walnut'}`}
            onClick={() => onTabChange('vault')}
          >
            <span className="clash-btn-inner">
              {progression.pendingChests > 0 && (
                <span className="dock-badge">{progression.pendingChests}</span>
              )}
              <HubTabVaultIcon />
              <span>Cofre</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'profile' ? 'blue' : 'walnut'}`}
            onClick={() => onTabChange('profile')}
          >
            <span className="clash-btn-inner">
              <HubTabProfileIcon />
              <span>Perfil</span>
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
