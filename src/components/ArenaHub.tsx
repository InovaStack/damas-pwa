'use client';

import React, { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Gem,
  Lock,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  User,
  Vault,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ARENAS,
  JOURNEY_NODES,
  SHOP_ITEMS,
  claimJourneyReward,
  getHighestUnlockedArena,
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
  BlackCrestEmblem,
  PlayerShieldAvatarIcon,
  VikingAvatarIcon,
  WhiteShieldEmblem,
} from './ArenaPieces.tsx';

export type HubTab = 'arenas' | 'journey' | 'shop' | 'vault' | 'profile';

interface ArenaHubProps {
  progression: PlayerProgression;
  onUpdateProgression: (next: PlayerProgression) => void;
  mode: 'ai' | 'pvp';
  difficulty: Difficulty;
  hasSavedMatch: boolean;
  onChangeModeAndDiff: (mode: 'ai' | 'pvp', difficulty: Difficulty) => void;
  onStartBattle: (resumeSaved: boolean) => void;
  onOpenSettings: () => void;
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
  mode,
  difficulty,
  hasSavedMatch,
  onChangeModeAndDiff,
  onStartBattle,
  onOpenSettings,
  isOffline,
}: ArenaHubProps) {
  const [tab, setTab] = useState<HubTab>('arenas');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(progression.playerName);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600);
  };

  const level = getPlayerLevel(progression.trophies, progression.stats.wins);
  const activeArena =
    ARENAS.find((a) => a.id === progression.selectedArena) || ARENAS[0];
  const highestArena = getHighestUnlockedArena(progression.trophies);

  const claimableJourneyCount = JOURNEY_NODES.filter(
    (n) => progression.trophies >= n.trophies && !progression.claimedJourneyIds.includes(n.id)
  ).length;
  const readyChestsCount = progression.chests.filter((c) => c.unlocked && !c.opened).length;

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
          <div className="hub-section">
            {/* Cartão da Arena Selecionada + Batalhar */}
            <div className="arena-hero-card">
              <div className="arena-hero-top">
                <div className="arena-mini-board" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => {
                    const isDark = i === 1 || i === 2;
                    return (
                      <div
                        key={i}
                        style={{
                          background: isDark ? activeArena.boardDark : activeArena.boardLight,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="arena-hero-info">
                  <span className="arena-tag">ARENA {activeArena.number}</span>
                  <h2 className="arena-hero-name">{activeArena.name}</h2>
                  <p className="arena-hero-sub">{activeArena.subtitle}</p>
                </div>
                <div className="trophy-counter">
                  <Trophy size={15} color="#fde047" />
                  <span>{progression.trophies}</span>
                </div>
              </div>

              {/* Seleção rápida de modo/dificuldade */}
              <div className="quick-mode-row">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`mode-chip ${mode === 'ai' && difficulty === lvl ? 'active' : ''}`}
                    onClick={() => onChangeModeAndDiff('ai', lvl)}
                  >
                    {lvl === 'easy' ? 'IA Fácil' : lvl === 'medium' ? 'IA Médio' : 'IA Difícil'}
                  </button>
                ))}
                <button
                  type="button"
                  className={`mode-chip ${mode === 'pvp' ? 'active' : ''}`}
                  onClick={() => onChangeModeAndDiff('pvp', difficulty)}
                >
                  2 Jog.
                </button>
              </div>

              <div className="battle-cta-row">
                {hasSavedMatch && (
                  <button
                    type="button"
                    className="clash-cta secondary"
                    onClick={() => onStartBattle(true)}
                  >
                    <Play size={16} fill="currentColor" />
                    <span>Continuar</span>
                  </button>
                )}
                <button
                  type="button"
                  className="clash-cta primary"
                  onClick={() => onStartBattle(false)}
                >
                  <Swords size={18} />
                  <span>BATALHAR NA ARENA</span>
                </button>
              </div>
            </div>

            {/* Mapa das Arenas & Traçado Sinuoso */}
            <div className="hub-card">
              <div className="hub-card-head">
                <h3>Mapa das Arenas</h3>
                <span className="hub-pill-tag">
                  Máx: Arena {highestArena.number}
                </span>
              </div>

              <div className="arena-trail-container">
                {/* Traçado SVG sinuoso conectando as 5 Arenas */}
                <svg
                  className="arena-trail-svg"
                  viewBox="0 0 320 420"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M 85 42 C 235 80, 235 125, 235 128 C 235 165, 85 180, 85 214 C 85 250, 235 268, 235 300 C 235 335, 85 352, 85 385"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.25)"
                    strokeWidth="8"
                    strokeDasharray="10 8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 85 42 C 235 80, 235 125, 235 128 C 235 165, 85 180, 85 214 C 85 250, 235 268, 235 300 C 235 335, 85 352, 85 385"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="560"
                    strokeDashoffset={Math.max(
                      0,
                      560 - ((highestArena.number - 1) / (ARENAS.length - 1)) * 560
                    )}
                  />
                </svg>

                <div className="arena-trail-nodes">
                  {ARENAS.map((arena, idx) => {
                    const unlocked = progression.trophies >= arena.minTrophies;
                    const selected = progression.selectedArena === arena.id;
                    const alignRight = idx % 2 === 1;
                    return (
                      <button
                        key={arena.id}
                        type="button"
                        onClick={() => handleSelectArena(arena.id, arena.minTrophies)}
                        className={`arena-node ${alignRight ? 'right' : 'left'} ${
                          unlocked ? 'unlocked' : 'locked'
                        } ${selected ? 'selected' : ''}`}
                      >
                        <div className="arena-node-board">
                          {[0, 1, 2, 3].map((sq) => (
                            <span
                              key={sq}
                              style={{
                                background:
                                  sq === 1 || sq === 2 ? arena.boardDark : arena.boardLight,
                              }}
                            />
                          ))}
                          {!unlocked && (
                            <div className="node-lock">
                              <Lock size={14} />
                            </div>
                          )}
                        </div>
                        <div className="arena-node-meta">
                          <span className="node-title">
                            {arena.number}. {arena.name}
                          </span>
                          <span className="node-req">
                            {selected ? (
                              <span className="node-active-badge">✓ Em Uso</span>
                            ) : unlocked ? (
                              'Desbloqueada • Toque para usar'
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
                    Nível {level} • {progression.trophies} Troféus (Recorde: {progression.bestTrophies})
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

              <button type="button" className="btn-full secondary" onClick={onOpenSettings}>
                Abrir Configurações da Arena
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Barra Inferior do Menu de Acesso (mesmos 5 botões borda dupla bronze/ouro!) */}
      <div className="bottom-dock">
        <nav className="action-bar" aria-label="Navegação do Menu">
          <button
            type="button"
            className={`clash-btn ${tab === 'arenas' ? 'blue' : 'walnut'}`}
            onClick={() => setTab('arenas')}
          >
            <span className="clash-btn-inner">
              <Swords size={20} color="#fde68a" />
              <span>Arenas</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'journey' ? 'blue' : 'walnut'}`}
            onClick={() => setTab('journey')}
          >
            <span className="clash-btn-inner">
              {claimableJourneyCount > 0 && <span className="dock-badge">{claimableJourneyCount}</span>}
              <Trophy size={20} color="#fde047" />
              <span>Jornada</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'shop' ? 'blue' : 'walnut'}`}
            onClick={() => setTab('shop')}
          >
            <span className="clash-btn-inner">
              <ShoppingBag size={20} color="#fde68a" />
              <span>Loja</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'vault' ? 'blue' : 'walnut'}`}
            onClick={() => setTab('vault')}
          >
            <span className="clash-btn-inner">
              {readyChestsCount > 0 && <span className="dock-badge">{readyChestsCount}</span>}
              <Shield size={20} color="#38bdf8" />
              <span>Cofre</span>
            </span>
          </button>

          <button
            type="button"
            className={`clash-btn ${tab === 'profile' ? 'blue' : 'walnut'}`}
            onClick={() => setTab('profile')}
          >
            <span className="clash-btn-inner">
              <User size={20} color="#e2e8f0" />
              <span>Perfil</span>
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
