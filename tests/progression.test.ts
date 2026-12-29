import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialProgression,
  resolveMatchTrophies,
  openVaultChest,
  claimJourneyReward,
  purchaseShopItem,
  migrateProgression,
} from '../src/lib/progression.ts';

test('Progressão inicial começa em 0 troféus, Arena 1 e 1 baú pendente', () => {
  const p = createInitialProgression();
  assert.equal(p.trophies, 0);
  assert.equal(p.currentArenaId, 1);
  assert.equal(p.highestArenaId, 1);
  assert.equal(p.pendingChests, 1);

  const res = openVaultChest(p, 'starter_chest');
  assert.ok(res);
  assert.equal(res.next.pendingChests, 0);
  assert.equal(openVaultChest(res.next, 'starter_chest'), null);
});

test('Multiplicadores, bônus de sequência (winStreak >= 2) e promoção com escudo', () => {
  let p = createInitialProgression();
  // 1ª vitória em IA Médio: 25 * 1.0 = +25
  let r1 = resolveMatchTrophies(p, {
    outcome: 'win',
    rankedMode: 'ai_medium',
    capturesByHuman: 3,
    kingsByHuman: 0,
  });
  assert.equal(r1.deltaTrophies, 25);
  assert.equal(r1.next.winStreak, 1);

  // 2ª vitória em IA Difícil: round(25 * 1.35) = 34 -> total 59
  let r2 = resolveMatchTrophies(r1.next, {
    outcome: 'win',
    rankedMode: 'ai_hard',
    capturesByHuman: 4,
    kingsByHuman: 1,
  });
  assert.equal(r2.deltaTrophies, 34);
  assert.equal(r2.next.winStreak, 2);

  // 3ª vitória em IA Médio (winStreak >= 2 => +5 bônus => 25 + 5 = +30 -> 89 => Promoção p/ Arena 2!)
  let r3 = resolveMatchTrophies(r2.next, {
    outcome: 'win',
    rankedMode: 'ai_medium',
    capturesByHuman: 5,
    kingsByHuman: 1,
  });
  assert.equal(r3.deltaTrophies, 30);
  assert.equal(r3.streakBonus, 5);
  assert.equal(r3.next.trophies, 89);
  assert.equal(r3.next.currentArenaId, 2);
  assert.equal(r3.next.highestArenaId, 2);
  assert.equal(r3.next.demotionShieldRemaining, 2);
  assert.ok(r3.promotedToArena && r3.promotedToArena.number === 2);
  assert.ok(r3.next.pendingChests > r2.next.pendingChests);
});

test('Escudo de rebaixamento impede queda abaixo do piso da Arena 2 (80 troféus)', () => {
  let p = createInitialProgression();
  p.trophies = 85;
  p.currentArenaId = 2;
  p.highestArenaId = 2;
  p.demotionShieldRemaining = 2;

  // Derrota com Arena 2 loss (-14): 85 - 14 = 71, mas escudo segura no piso 80!
  const loss1 = resolveMatchTrophies(p, {
    outcome: 'loss',
    rankedMode: 'ai_medium',
    capturesByHuman: 1,
    kingsByHuman: 0,
  });
  assert.equal(loss1.shieldUsed, true);
  assert.equal(loss1.shieldPreventedDemotion, true);
  assert.equal(loss1.next.trophies, 80);
  assert.equal(loss1.next.currentArenaId, 2);
  assert.equal(loss1.next.demotionShieldRemaining, 1);

  // Consome 2º escudo
  const loss2 = resolveMatchTrophies(loss1.next, {
    outcome: 'loss',
    rankedMode: 'ai_medium',
    capturesByHuman: 0,
    kingsByHuman: 0,
  });
  assert.equal(loss2.next.trophies, 80);
  assert.equal(loss2.next.demotionShieldRemaining, 0);

  // Sem escudo: cai abaixo de 80 (80 - 14 = 66) e volta à Arena 1
  const loss3 = resolveMatchTrophies(loss2.next, {
    outcome: 'loss',
    rankedMode: 'ai_medium',
    capturesByHuman: 0,
    kingsByHuman: 0,
  });
  assert.equal(loss3.shieldUsed, false);
  assert.equal(loss3.next.trophies, 66);
  assert.equal(loss3.next.currentArenaId, 1);
});

test('Modo 2 Jogadores local (local_2p) e empate têm delta 0 de troféus', () => {
  const p = createInitialProgression();
  p.trophies = 50;
  const r2p = resolveMatchTrophies(p, {
    outcome: 'win',
    rankedMode: 'local_2p',
    capturesByHuman: 4,
    kingsByHuman: 0,
  });
  assert.equal(r2p.deltaTrophies, 0);
  assert.equal(r2p.next.trophies, 50);

  const draw = resolveMatchTrophies(p, {
    outcome: 'draw',
    rankedMode: 'ai_medium',
    capturesByHuman: 2,
    kingsByHuman: 0,
  });
  assert.equal(draw.deltaTrophies, 0);
});

test('Jornada, Loja e Migração de schema funcionam corretamente', () => {
  const p = createInitialProgression();
  p.trophies = 90;
  const claim = claimJourneyReward(p, 'j80');
  assert.ok(claim);
  assert.ok(claim.next.claimedJourneyMilestones.includes(80));

  const buy = purchaseShopItem(p, 'piece_sapphire_steel');
  assert.ok(buy);
  assert.equal(buy.next.selectedPieceStyle, 'sapphire_steel');

  const migrated = migrateProgression({ trophies: 210, bestTrophies: 250 });
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.currentArenaId, 3);
  assert.equal(migrated.highestArenaId, 3);
});
