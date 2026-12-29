export type ArenaNumber = 1 | 2 | 3 | 4 | 5;
export type ArenaId = 'arena1' | 'arena2' | 'arena3' | 'arena4' | 'arena5';
export type PieceStyleId = 'classic_gold' | 'sapphire_steel' | 'imperial_gold' | 'arcane_frost';
export type AvatarId = 'shield' | 'viking' | 'crown' | 'swords';
export type RankedMode = 'ai_easy' | 'ai_medium' | 'ai_hard' | 'local_2p';

export interface ArenaDef {
  id: ArenaId;
  number: ArenaNumber;
  name: string;
  subtitle: string;
  minTrophies: number;
  baseWin: number;
  loss: number;
  themeKey: 'arena' | 'navy' | 'wood';
  accentColor: string;
  boardLight: string;
  boardDark: string;
  rewardGold: number;
}

export interface JourneyNode {
  id: string;
  trophies: number;
  title: string;
  rewardType: 'gold' | 'gems' | 'chest' | 'arena' | 'title';
  amount?: number;
  label: string;
  arenaId?: ArenaId;
  titleName?: string;
}

export interface ShopItem {
  id: string;
  category: 'piece' | 'avatar' | 'chest';
  name: string;
  description: string;
  currency: 'gold' | 'gems';
  price: number;
  pieceStyleId?: PieceStyleId;
  avatarId?: AvatarId;
  chestReward?: { gold: number; gems: number };
}

export interface VaultChest {
  id: string;
  name: string;
  rarity: 'madeira' | 'prata' | 'real' | 'lendario';
  goldMin: number;
  goldMax: number;
  gemsMin: number;
  gemsMax: number;
  unlocked: boolean;
  opened: boolean;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  check: (p: PlayerProgression) => boolean;
}

export interface PlayerProgression {
  schemaVersion: number;
  playerName: string;
  title: string;
  unlockedTitles: string[];
  avatarId: AvatarId;
  unlockedAvatars: AvatarId[];
  trophies: number;
  highestTrophies: number;
  currentArenaId: ArenaNumber;
  highestArenaId: ArenaNumber;
  winStreak: number;
  demotionShieldRemaining: number;
  claimedJourneyMilestones: number[];
  claimedJourneyIds: string[];
  pendingChests: number;
  gold: number;
  gems: number;
  selectedArena: ArenaId;
  selectedPieceStyle: PieceStyleId;
  unlockedPieceStyles: PieceStyleId[];
  chests: VaultChest[];
  victoryChestProgress: number;
  stats: {
    matches: number;
    wins: number;
    draws: number;
    losses: number;
    captures: number;
    kings: number;
    bestStreak: number;
  };
}

export const PROGRESSION_SCHEMA_VERSION = 2;
export const PROGRESSION_STORAGE_KEY = 'damas_king_progression_v2';
export const LEGACY_PROGRESSION_KEY = 'damas_king_progression_v1';

export const ARENAS_CONFIG: ArenaDef[] = [
  {
    id: 'arena1',
    number: 1,
    name: 'Pátio Real',
    subtitle: 'Pedra & Azul Real',
    minTrophies: 0,
    baseWin: 25,
    loss: -10,
    themeKey: 'arena',
    accentColor: '#3b82f6',
    boardLight: '#e6dfd1',
    boardDark: '#2a476e',
    rewardGold: 50,
  },
  {
    id: 'arena2',
    number: 2,
    name: 'Fortaleza Safira',
    subtitle: 'Gelo & Azul Marinho',
    minTrophies: 80,
    baseWin: 30,
    loss: -14,
    themeKey: 'navy',
    accentColor: '#38bdf8',
    boardLight: '#d7e2f2',
    boardDark: '#193466',
    rewardGold: 80,
  },
  {
    id: 'arena3',
    number: 3,
    name: 'Taberna de Carvalho',
    subtitle: 'Madeira Nobre & Bronze',
    minTrophies: 200,
    baseWin: 35,
    loss: -18,
    themeKey: 'wood',
    accentColor: '#f59e0b',
    boardLight: '#ebd2aa',
    boardDark: '#7d4c29',
    rewardGold: 120,
  },
  {
    id: 'arena4',
    number: 4,
    name: 'Cidadela Dourada',
    subtitle: 'Ouro Imperial & Ardósia',
    minTrophies: 380,
    baseWin: 40,
    loss: -22,
    themeKey: 'arena',
    accentColor: '#fbbf24',
    boardLight: '#f3e7c9',
    boardDark: '#243b55',
    rewardGold: 180,
  },
  {
    id: 'arena5',
    number: 5,
    name: 'Trono Lendário',
    subtitle: 'Mestre da Arena 8×8',
    minTrophies: 600,
    baseWin: 45,
    loss: -26,
    themeKey: 'navy',
    accentColor: '#a855f7',
    boardLight: '#e2e8f0',
    boardDark: '#1e1b4b',
    rewardGold: 300,
  },
];

export const ARENAS = ARENAS_CONFIG;

export const JOURNEY_NODES: JourneyNode[] = [
  { id: 'j0', trophies: 0, title: 'Início da Jornada', rewardType: 'arena', arenaId: 'arena1', label: 'Arena 1: Pátio Real' },
  { id: 'j40', trophies: 40, title: 'Primeiras Capturas', rewardType: 'gold', amount: 80, label: '+80 Ouro' },
  { id: 'j80', trophies: 80, title: 'Portões da Fortaleza', rewardType: 'arena', arenaId: 'arena2', label: 'Arena 2: Fortaleza Safira' },
  { id: 'j140', trophies: 140, title: 'Tesouro Real', rewardType: 'gems', amount: 15, label: '+15 Gemas' },
  { id: 'j200', trophies: 200, title: 'Mestre da Taberna', rewardType: 'arena', arenaId: 'arena3', label: 'Arena 3: Carvalho' },
  { id: 'j280', trophies: 280, title: 'Título Real', rewardType: 'title', titleName: 'Estrategista', label: 'Título: Estrategista' },
  { id: 'j380', trophies: 380, title: 'Acesso Imperial', rewardType: 'arena', arenaId: 'arena4', label: 'Arena 4: Cidadela' },
  { id: 'j480', trophies: 480, title: 'Cofre do Campeão', rewardType: 'gold', amount: 250, label: '+250 Ouro' },
  { id: 'j600', trophies: 600, title: 'Ápice da Arena', rewardType: 'arena', arenaId: 'arena5', label: 'Arena 5: Trono Lendário' },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'piece_classic_gold',
    category: 'piece',
    name: 'Escudos Reais',
    description: 'Conjunto oficial de marfim, ouro e brasões safira.',
    currency: 'gold',
    price: 0,
    pieceStyleId: 'classic_gold',
  },
  {
    id: 'piece_sapphire_steel',
    category: 'piece',
    name: 'Aço Safira',
    description: 'Peças polidas com brilho azul-celeste e borda prateada.',
    currency: 'gold',
    price: 150,
    pieceStyleId: 'sapphire_steel',
  },
  {
    id: 'piece_imperial_gold',
    category: 'piece',
    name: 'Ouro Imperial',
    description: 'Acabamento dourado real para dominar a mesa 3D.',
    currency: 'gold',
    price: 300,
    pieceStyleId: 'imperial_gold',
  },
  {
    id: 'piece_arcane_frost',
    category: 'piece',
    name: 'Cristal Arcano',
    description: 'Peças com aura mística azul-violeta da Arena Lendária.',
    currency: 'gems',
    price: 15,
    pieceStyleId: 'arcane_frost',
  },
  {
    id: 'avatar_viking',
    category: 'avatar',
    name: 'Elmo Viking',
    description: 'Emblema de guerreiro para o seu perfil na Arena.',
    currency: 'gold',
    price: 120,
    avatarId: 'viking',
  },
  {
    id: 'avatar_crown',
    category: 'avatar',
    name: 'Coroa Suprema',
    description: 'Insígnia dourada dos grandes mestres de Damas.',
    currency: 'gems',
    price: 12,
    avatarId: 'crown',
  },
  {
    id: 'chest_royal_pack',
    category: 'chest',
    name: 'Sacola de Ouro',
    description: 'Troque 10 Gemas por +180 Moedas de Ouro no cofre.',
    currency: 'gems',
    price: 10,
    chestReward: { gold: 180, gems: 0 },
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_win',
    name: 'Batismo de Fogo',
    description: 'Vença sua primeira partida na Arena.',
    check: (p) => p.stats.wins >= 1,
  },
  {
    id: 'hunter_10',
    name: 'Caçador de Peças',
    description: 'Capture 10 peças adversárias no total.',
    check: (p) => p.stats.captures >= 10,
  },
  {
    id: 'king_maker',
    name: 'Coroação Real',
    description: 'Promova 3 peças a Dama em partidas.',
    check: (p) => p.stats.kings >= 3,
  },
  {
    id: 'streak_3',
    name: 'Imparável',
    description: 'Alcance uma sequência de 3 vitórias seguidas.',
    check: (p) => p.stats.bestStreak >= 3,
  },
];

export function createInitialProgression(): PlayerProgression {
  return {
    schemaVersion: PROGRESSION_SCHEMA_VERSION,
    playerName: 'Comandante',
    title: 'Recruta da Arena',
    unlockedTitles: ['Recruta da Arena'],
    avatarId: 'shield',
    unlockedAvatars: ['shield', 'swords'],
    trophies: 0,
    highestTrophies: 0,
    currentArenaId: 1,
    highestArenaId: 1,
    winStreak: 0,
    demotionShieldRemaining: 0,
    claimedJourneyMilestones: [0],
    claimedJourneyIds: ['j0'],
    pendingChests: 1,
    gold: 250,
    gems: 20,
    selectedArena: 'arena1',
    selectedPieceStyle: 'classic_gold',
    unlockedPieceStyles: ['classic_gold'],
    chests: [
      {
        id: 'starter_chest',
        name: 'Baú de Boas-Vindas',
        rarity: 'madeira',
        goldMin: 90,
        goldMax: 120,
        gemsMin: 5,
        gemsMax: 8,
        unlocked: true,
        opened: false,
      },
      {
        id: 'royal_chest',
        name: 'Baú Real de Ouro',
        rarity: 'real',
        goldMin: 240,
        goldMax: 320,
        gemsMin: 15,
        gemsMax: 25,
        unlocked: false,
        opened: false,
      },
    ],
    victoryChestProgress: 0,
    stats: {
      matches: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      captures: 0,
      kings: 0,
      bestStreak: 0,
    },
  };
}

export function migrateProgression(raw: unknown): PlayerProgression {
  const base = createInitialProgression();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const trophies = typeof r.trophies === 'number' && r.trophies >= 0 ? r.trophies : base.trophies;
  const highestArena = getHighestUnlockedArena(
    typeof r.highestTrophies === 'number'
      ? r.highestTrophies
      : typeof r.bestTrophies === 'number'
      ? (r.bestTrophies as number)
      : trophies
  );
  const curArena = getHighestUnlockedArena(trophies);
  const legacyStats = (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Record<
    string,
    number
  >;
  const chests = Array.isArray(r.chests) ? (r.chests as VaultChest[]) : base.chests;
  const computedPending = chests.filter((c) => c.unlocked && !c.opened).length;

  return {
    ...base,
    ...(r as Partial<PlayerProgression>),
    schemaVersion: PROGRESSION_SCHEMA_VERSION,
    trophies,
    highestTrophies: Math.max(
      trophies,
      typeof r.highestTrophies === 'number'
        ? r.highestTrophies
        : typeof r.bestTrophies === 'number'
        ? (r.bestTrophies as number)
        : 0
    ),
    currentArenaId: curArena.number,
    highestArenaId: Math.max(
      highestArena.number,
      typeof r.highestArenaId === 'number' ? r.highestArenaId : 1
    ) as ArenaNumber,
    winStreak:
      typeof r.winStreak === 'number'
        ? r.winStreak
        : typeof legacyStats.streak === 'number'
        ? legacyStats.streak
        : 0,
    demotionShieldRemaining:
      typeof r.demotionShieldRemaining === 'number' ? r.demotionShieldRemaining : 0,
    pendingChests: typeof r.pendingChests === 'number' ? r.pendingChests : computedPending,
    claimedJourneyMilestones: Array.isArray(r.claimedJourneyMilestones)
      ? (r.claimedJourneyMilestones as number[])
      : base.claimedJourneyMilestones,
    chests,
    stats: {
      ...base.stats,
      ...legacyStats,
    },
  };
}

export function getArenaByNumber(num: ArenaNumber): ArenaDef {
  return ARENAS_CONFIG.find((a) => a.number === num) || ARENAS_CONFIG[0];
}

export function getUnlockedArenas(trophies: number): ArenaDef[] {
  return ARENAS_CONFIG.filter((a) => trophies >= a.minTrophies);
}

export function getHighestUnlockedArena(trophies: number): ArenaDef {
  const unlocked = getUnlockedArenas(trophies);
  return unlocked[unlocked.length - 1] || ARENAS_CONFIG[0];
}

export function getNextArena(currentNumber: ArenaNumber): ArenaDef | null {
  return ARENAS_CONFIG.find((a) => a.number === currentNumber + 1) || null;
}

export function getPlayerLevel(trophies: number, wins: number): number {
  return Math.max(1, Math.floor((trophies + wins * 25) / 80) + 1);
}

const MODE_MULTIPLIER: Record<RankedMode, number> = {
  ai_easy: 0.6,
  ai_medium: 1.0,
  ai_hard: 1.35,
  local_2p: 0,
};

export interface MatchResolutionResult {
  next: PlayerProgression;
  deltaTrophies: number;
  deltaGold: number;
  deltaGems: number;
  streakBonus: number;
  shieldUsed: boolean;
  shieldPreventedDemotion: boolean;
  promotedToArena: ArenaDef | null;
}

/**
 * Resolve o resultado pós-partida conforme as regras de troféus, multiplicadores,
 * sequência de vitórias, escudo de rebaixamento e promoção de Arena.
 */
export function resolveMatchTrophies(
  prev: PlayerProgression,
  params: {
    outcome: 'win' | 'loss' | 'draw';
    rankedMode: RankedMode;
    capturesByHuman: number;
    kingsByHuman: number;
  }
): MatchResolutionResult {
  const currentArena = getArenaByNumber(prev.currentArenaId);
  const mult = MODE_MULTIPLIER[params.rankedMode];
  const isLocal2P = params.rankedMode === 'local_2p';

  let nextTrophies = prev.trophies;
  let deltaTrophies = 0;
  let streakBonus = 0;
  let nextWinStreak = prev.winStreak;
  let nextShield = prev.demotionShieldRemaining;
  let shieldUsed = false;
  let shieldPreventedDemotion = false;

  if (!isLocal2P) {
    if (params.outcome === 'win') {
      streakBonus = prev.winStreak >= 2 ? 5 : 0;
      deltaTrophies = Math.round(currentArena.baseWin * mult) + streakBonus;
      nextTrophies = prev.trophies + deltaTrophies;
      nextWinStreak = prev.winStreak + 1;
    } else if (params.outcome === 'loss') {
      nextWinStreak = 0;
      if (prev.demotionShieldRemaining > 0) {
        shieldUsed = true;
        nextShield = prev.demotionShieldRemaining - 1;
        const rawCandidate = prev.trophies + currentArena.loss;
        if (rawCandidate < currentArena.minTrophies) {
          shieldPreventedDemotion = true;
        }
        nextTrophies = Math.max(currentArena.minTrophies, rawCandidate);
        deltaTrophies = nextTrophies - prev.trophies;
      } else {
        nextTrophies = Math.max(0, prev.trophies + currentArena.loss);
        deltaTrophies = nextTrophies - prev.trophies;
      }
    } else {
      deltaTrophies = 0;
    }
  }

  // Recompensas de Ouro & Gemas
  const goldBase: Record<RankedMode, Record<'win' | 'loss' | 'draw', number>> = {
    ai_easy: { win: 45, draw: 15, loss: 10 },
    ai_medium: { win: 75, draw: 25, loss: 15 },
    ai_hard: { win: 120, draw: 40, loss: 20 },
    local_2p: { win: 25, draw: 15, loss: 15 },
  };
  const deltaGold =
    goldBase[params.rankedMode][params.outcome] + params.capturesByHuman * 3;
  const deltaGems =
    !isLocal2P && params.outcome === 'win'
      ? params.rankedMode === 'ai_hard'
        ? 3
        : 1
      : 0;

  // Atualizar Arena Atual e Promoção
  const newArenaByTrophies = getHighestUnlockedArena(nextTrophies);
  let nextHighestArenaId = prev.highestArenaId;
  let promotedToArena: ArenaDef | null = null;
  let nextSelectedArena = prev.selectedArena;

  const nextChests = prev.chests.map((c) => ({ ...c }));
  let addedChests = 0;

  if (newArenaByTrophies.number > prev.highestArenaId) {
    promotedToArena = newArenaByTrophies;
    nextHighestArenaId = newArenaByTrophies.number;
    nextShield = 2;
    addedChests += 1;
    nextSelectedArena = newArenaByTrophies.id;
    nextChests.push({
      id: `promo_arena_${newArenaByTrophies.number}_${Date.now()}`,
      name: `Baú da Arena ${newArenaByTrophies.number}`,
      rarity: newArenaByTrophies.number >= 4 ? 'lendario' : 'prata',
      goldMin: 120 + newArenaByTrophies.number * 35,
      goldMax: 160 + newArenaByTrophies.number * 45,
      gemsMin: 8 + newArenaByTrophies.number * 2,
      gemsMax: 12 + newArenaByTrophies.number * 3,
      unlocked: true,
      opened: false,
    });
  }

  // Baú de 3 vitórias no Cofre
  let nextVictoryProgress = prev.victoryChestProgress + (params.outcome === 'win' ? 1 : 0);
  if (nextVictoryProgress >= 3) {
    nextVictoryProgress = 0;
    const royal = nextChests.find((c) => c.id === 'royal_chest');
    if (royal) {
      if (!royal.unlocked || royal.opened) addedChests += 1;
      royal.unlocked = true;
      royal.opened = false;
    }
  }

  const nextBestStreak = Math.max(prev.stats.bestStreak, nextWinStreak);
  const nextPendingChests = prev.pendingChests + addedChests;

  const next: PlayerProgression = {
    ...prev,
    trophies: nextTrophies,
    highestTrophies: Math.max(prev.highestTrophies, nextTrophies),
    currentArenaId: newArenaByTrophies.number,
    highestArenaId: nextHighestArenaId,
    winStreak: nextWinStreak,
    demotionShieldRemaining: nextShield,
    pendingChests: nextPendingChests,
    selectedArena: nextSelectedArena,
    gold: prev.gold + deltaGold,
    gems: prev.gems + deltaGems,
    chests: nextChests,
    victoryChestProgress: nextVictoryProgress,
    stats: {
      matches: prev.stats.matches + 1,
      wins: prev.stats.wins + (params.outcome === 'win' ? 1 : 0),
      draws: prev.stats.draws + (params.outcome === 'draw' ? 1 : 0),
      losses: prev.stats.losses + (params.outcome === 'loss' ? 1 : 0),
      captures: prev.stats.captures + params.capturesByHuman,
      kings: prev.stats.kings + params.kingsByHuman,
      bestStreak: nextBestStreak,
    },
  };

  return {
    next,
    deltaTrophies,
    deltaGold,
    deltaGems,
    streakBonus,
    shieldUsed,
    shieldPreventedDemotion,
    promotedToArena,
  };
}

export function openVaultChest(
  prev: PlayerProgression,
  chestId: string
): { next: PlayerProgression; gold: number; gems: number } | null {
  const idx = prev.chests.findIndex((c) => c.id === chestId);
  if (idx === -1) return null;
  const chest = prev.chests[idx];
  if (!chest.unlocked || chest.opened) return null;

  const gold = Math.round((chest.goldMin + chest.goldMax) / 2);
  const gems = Math.round((chest.gemsMin + chest.gemsMax) / 2);
  const nextChests = prev.chests.map((c, i) => (i === idx ? { ...c, opened: true } : c));

  return {
    next: {
      ...prev,
      gold: prev.gold + gold,
      gems: prev.gems + gems,
      pendingChests: Math.max(0, prev.pendingChests - 1),
      chests: nextChests,
    },
    gold,
    gems,
  };
}

export function claimJourneyReward(
  prev: PlayerProgression,
  nodeId: string
): { next: PlayerProgression; rewardText: string } | null {
  const node = JOURNEY_NODES.find((n) => n.id === nodeId);
  if (!node) return null;
  if (prev.trophies < node.trophies) return null;
  if (
    prev.claimedJourneyIds.includes(nodeId) ||
    prev.claimedJourneyMilestones.includes(node.trophies)
  ) {
    return null;
  }

  const next: PlayerProgression = {
    ...prev,
    claimedJourneyIds: [...prev.claimedJourneyIds, nodeId],
    claimedJourneyMilestones: [...prev.claimedJourneyMilestones, node.trophies],
    unlockedTitles: [...prev.unlockedTitles],
  };

  if (node.rewardType === 'gold' && node.amount) {
    next.gold += node.amount;
  } else if (node.rewardType === 'gems' && node.amount) {
    next.gems += node.amount;
  } else if (node.rewardType === 'title' && node.titleName) {
    if (!next.unlockedTitles.includes(node.titleName)) {
      next.unlockedTitles.push(node.titleName);
    }
    next.title = node.titleName;
  } else if (node.rewardType === 'arena' && node.arenaId) {
    next.selectedArena = node.arenaId;
  }

  return { next, rewardText: node.label };
}

export function purchaseShopItem(
  prev: PlayerProgression,
  itemId: string
): { next: PlayerProgression; message: string } | null {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return null;

  if (item.currency === 'gold' && prev.gold < item.price) return null;
  if (item.currency === 'gems' && prev.gems < item.price) return null;

  const next: PlayerProgression = {
    ...prev,
    gold: item.currency === 'gold' ? prev.gold - item.price : prev.gold,
    gems: item.currency === 'gems' ? prev.gems - item.price : prev.gems,
    unlockedPieceStyles: [...prev.unlockedPieceStyles],
    unlockedAvatars: [...prev.unlockedAvatars],
  };

  if (item.category === 'piece' && item.pieceStyleId) {
    if (!next.unlockedPieceStyles.includes(item.pieceStyleId)) {
      next.unlockedPieceStyles.push(item.pieceStyleId);
    }
    next.selectedPieceStyle = item.pieceStyleId;
    return { next, message: `${item.name} equipado!` };
  }

  if (item.category === 'avatar' && item.avatarId) {
    if (!next.unlockedAvatars.includes(item.avatarId)) {
      next.unlockedAvatars.push(item.avatarId);
    }
    next.avatarId = item.avatarId;
    return { next, message: `Avatar ${item.name} equipado!` };
  }

  if (item.category === 'chest' && item.chestReward) {
    next.gold += item.chestReward.gold;
    next.gems += item.chestReward.gems;
    return { next, message: `+${item.chestReward.gold} Ouro adicionado ao Cofre!` };
  }

  return null;
}
