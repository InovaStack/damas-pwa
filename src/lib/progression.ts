export type ArenaId = 'arena1' | 'arena2' | 'arena3' | 'arena4' | 'arena5';
export type PieceStyleId = 'classic_gold' | 'sapphire_steel' | 'imperial_gold' | 'arcane_frost';
export type AvatarId = 'shield' | 'viking' | 'crown' | 'swords';

export interface ArenaDef {
  id: ArenaId;
  number: number;
  name: string;
  subtitle: string;
  minTrophies: number;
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
  playerName: string;
  title: string;
  unlockedTitles: string[];
  avatarId: AvatarId;
  unlockedAvatars: AvatarId[];
  trophies: number;
  bestTrophies: number;
  gold: number;
  gems: number;
  selectedArena: ArenaId;
  selectedPieceStyle: PieceStyleId;
  unlockedPieceStyles: PieceStyleId[];
  claimedJourneyIds: string[];
  chests: VaultChest[];
  victoryChestProgress: number; // 0..3 vitórias para ganhar um Baú Real
  stats: {
    matches: number;
    wins: number;
    draws: number;
    losses: number;
    captures: number;
    kings: number;
    streak: number;
    bestStreak: number;
  };
}

export const ARENAS: ArenaDef[] = [
  {
    id: 'arena1',
    number: 1,
    name: 'Pátio Real',
    subtitle: 'Pedra & Azul Real',
    minTrophies: 0,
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
    themeKey: 'navy',
    accentColor: '#a855f7',
    boardLight: '#e2e8f0',
    boardDark: '#1e1b4b',
    rewardGold: 300,
  },
];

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

export const PROGRESSION_STORAGE_KEY = 'damas_king_progression_v1';

export function createInitialProgression(): PlayerProgression {
  return {
    playerName: 'Comandante',
    title: 'Recruta da Arena',
    unlockedTitles: ['Recruta da Arena'],
    avatarId: 'shield',
    unlockedAvatars: ['shield', 'swords'],
    trophies: 0,
    bestTrophies: 0,
    gold: 250,
    gems: 20,
    selectedArena: 'arena1',
    selectedPieceStyle: 'classic_gold',
    unlockedPieceStyles: ['classic_gold'],
    claimedJourneyIds: ['j0'],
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
        id: 'silver_chest',
        name: 'Baú da Fortaleza',
        rarity: 'prata',
        goldMin: 140,
        goldMax: 190,
        gemsMin: 8,
        gemsMax: 14,
        unlocked: false,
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
      streak: 0,
      bestStreak: 0,
    },
  };
}

export function getUnlockedArenas(trophies: number): ArenaDef[] {
  return ARENAS.filter((a) => trophies >= a.minTrophies);
}

export function getHighestUnlockedArena(trophies: number): ArenaDef {
  const unlocked = getUnlockedArenas(trophies);
  return unlocked[unlocked.length - 1] || ARENAS[0];
}

export function getPlayerLevel(trophies: number, wins: number): number {
  return Math.max(1, Math.floor((trophies + wins * 25) / 80) + 1);
}

export function recordMatchOutcome(
  prev: PlayerProgression,
  params: {
    outcome: 'win' | 'loss' | 'draw';
    difficulty: 'easy' | 'medium' | 'hard';
    mode: 'ai' | 'pvp';
    capturesByHuman: number;
    kingsByHuman: number;
  }
): {
  next: PlayerProgression;
  deltaTrophies: number;
  deltaGold: number;
  deltaGems: number;
  unlockedArena: ArenaDef | null;
} {
  const trophyTable = {
    easy: { win: 20, draw: 6, loss: -8 },
    medium: { win: 32, draw: 10, loss: -12 },
    hard: { win: 48, draw: 15, loss: -15 },
  };
  const goldTable = {
    easy: { win: 45, draw: 15, loss: 10 },
    medium: { win: 75, draw: 25, loss: 15 },
    hard: { win: 120, draw: 40, loss: 20 },
  };

  const diff = params.difficulty;
  const rawTrophies =
    params.mode === 'pvp'
      ? params.outcome === 'win'
        ? 15
        : 8
      : trophyTable[diff][params.outcome];

  const nextTrophies = Math.max(0, prev.trophies + rawTrophies);
  const deltaTrophies = nextTrophies - prev.trophies;
  const deltaGold =
    params.mode === 'pvp'
      ? 25
      : goldTable[diff][params.outcome] + params.capturesByHuman * 3;
  const deltaGems = params.outcome === 'win' && diff === 'hard' ? 3 : params.outcome === 'win' ? 1 : 0;

  const nextStreak = params.outcome === 'win' ? prev.stats.streak + 1 : 0;
  const nextBestStreak = Math.max(prev.stats.bestStreak, nextStreak);

  let nextVictoryProgress = prev.victoryChestProgress + (params.outcome === 'win' ? 1 : 0);
  const nextChests = prev.chests.map((c) => ({ ...c }));

  // Desbloqueia baús do cofre conforme vitórias
  if (params.outcome === 'win') {
    const silver = nextChests.find((c) => c.id === 'silver_chest');
    if (silver && !silver.unlocked) silver.unlocked = true;
  }
  if (nextVictoryProgress >= 3) {
    nextVictoryProgress = 0;
    const royal = nextChests.find((c) => c.id === 'royal_chest');
    if (royal) {
      royal.unlocked = true;
      royal.opened = false;
    }
  }

  const prevHighest = getHighestUnlockedArena(prev.trophies);
  const newHighest = getHighestUnlockedArena(nextTrophies);
  const unlockedArena = newHighest.id !== prevHighest.id ? newHighest : null;

  const next: PlayerProgression = {
    ...prev,
    trophies: nextTrophies,
    bestTrophies: Math.max(prev.bestTrophies, nextTrophies),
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
      streak: nextStreak,
      bestStreak: nextBestStreak,
    },
  };

  return { next, deltaTrophies, deltaGold, deltaGems, unlockedArena };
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
  if (prev.claimedJourneyIds.includes(nodeId)) return null;

  const next: PlayerProgression = {
    ...prev,
    claimedJourneyIds: [...prev.claimedJourneyIds, nodeId],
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
