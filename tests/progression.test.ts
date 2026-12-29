import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialProgression,
  recordMatchOutcome,
  openVaultChest,
  claimJourneyReward,
  purchaseShopItem,
  getHighestUnlockedArena,
} from '../src/lib/progression.ts';

test('Progressão inicial desbloqueia Arena 1 e permite abrir baú inicial', () => {
  const p = createInitialProgression();
  assert.equal(getHighestUnlockedArena(p.trophies).id, 'arena1');

  const res = openVaultChest(p, 'starter_chest');
  assert.ok(res);
  assert.ok(res.gold > 0 && res.gems > 0);
  assert.equal(res.next.gold, p.gold + res.gold);
  assert.equal(openVaultChest(res.next, 'starter_chest'), null);
});

test('Vitórias concedem troféus, ouro e desbloqueiam Arena 2 aos 80 troféus', () => {
  let p = createInitialProgression();
  for (let i = 0; i < 3; i++) {
    const out = recordMatchOutcome(p, {
      outcome: 'win',
      difficulty: 'medium',
      mode: 'ai',
      capturesByHuman: 4,
      kingsByHuman: 1,
    });
    p = out.next;
  }
  assert.equal(p.trophies, 96);
  assert.equal(getHighestUnlockedArena(p.trophies).id, 'arena2');

  const claim = claimJourneyReward(p, 'j80');
  assert.ok(claim);
  assert.equal(claim.next.selectedArena, 'arena2');
});

test('Loja permite comprar e equipar estilo de peça com ouro', () => {
  const p = createInitialProgression();
  const buy = purchaseShopItem(p, 'piece_sapphire_steel');
  assert.ok(buy);
  assert.equal(buy.next.selectedPieceStyle, 'sapphire_steel');
  assert.equal(buy.next.gold, p.gold - 150);
});
