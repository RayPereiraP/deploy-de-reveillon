// Testes da lógica do jogo. Rodar com: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');

test('relógio vai de 23:59:00 até 00:00:00', () => {
  assert.equal(L.clockText(0), '23:59:00');
  assert.equal(L.clockText(9.7), '23:59:09');
  assert.equal(L.clockText(59.99), '23:59:59');
  assert.equal(L.clockText(60), '00:00:00');
});

test('o jogo fica mais difícil com o tempo', () => {
  assert.ok(L.spawnInterval(55) < L.spawnInterval(5));
  assert.ok(L.fallSpeed(55) > L.fallSpeed(5));
  assert.ok(L.spawnWeights(55).bug > L.spawnWeights(5).bug);
  assert.equal(L.difficulty(-1), 0);
  assert.equal(L.difficulty(120), 1);
});

test('sorteio de itens respeita os pesos', () => {
  assert.equal(L.pickItem(0, () => 0), 'coffee');
  assert.equal(L.pickItem(0, () => 0.9999), 'double');
  const counts = {};
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5000; i++) {
    const t = L.pickItem(30, rand);
    counts[t] = (counts[t] || 0) + 1;
  }
  assert.ok(counts.coffee > counts.star, 'café aparece mais que estrela');
  assert.ok(Object.keys(counts).every((k) => k in L.ITEMS));
});

test('colisão entre retângulos', () => {
  const player = { x: 100, y: 500, w: 64, h: 56 };
  assert.equal(L.collides(player, { x: 120, y: 510, w: 40, h: 40 }), true);
  assert.equal(L.collides(player, { x: 300, y: 510, w: 40, h: 40 }), false);
  assert.equal(L.collides(player, { x: 157, y: 510, w: 40, h: 40 }), false, 'só encostar na borda não conta');
});

test('itens bons somam pontos e aumentam o combo até o máximo', () => {
  const s = L.createState();
  assert.deepEqual(L.applyCatch(s, 'coffee', 1), { result: 'points', gained: 10, multiplier: 1 });
  assert.equal(L.applyCatch(s, 'feature', 2).gained, 50); // 25 x combo 2
  for (let i = 0; i < 10; i++) L.applyCatch(s, 'coffee', 3);
  assert.equal(s.combo, L.MAX_COMBO);
  assert.equal(s.bestCombo, L.MAX_COMBO);
});

test('bug tira vida, zera o combo e acaba o jogo na última vida', () => {
  const s = L.createState();
  L.applyCatch(s, 'coffee', 1);
  assert.equal(L.applyCatch(s, 'bug', 2).gameOver, false);
  assert.equal(s.lives, 2);
  assert.equal(s.combo, 1);
  L.applyCatch(s, 'fire', 3);
  assert.equal(L.applyCatch(s, 'bug', 4).gameOver, true);
  assert.equal(s.lives, 0);
});

test('escudo (code review) bloqueia bugs enquanto dura', () => {
  const s = L.createState();
  L.applyCatch(s, 'shield', 10);
  assert.equal(L.applyCatch(s, 'bug', 12).result, 'blocked');
  assert.equal(s.lives, 3);
  assert.equal(L.applyCatch(s, 'bug', 10 + L.POWER_UP_SECONDS + 0.1).result, 'hit');
  assert.equal(s.lives, 2);
});

test('commit em dobro multiplica os pontos por 2', () => {
  const s = L.createState();
  L.applyCatch(s, 'double', 0);
  assert.equal(L.applyCatch(s, 'star', 1).gained, 100);
  assert.equal(L.applyCatch(s, 'coffee', 8).gained, 20); // acabou o x2, combo 2
});

test('bônus de vitória e títulos', () => {
  const s = L.createState();
  assert.equal(L.victoryBonus(s), 300);
  assert.match(L.rank(3000, true), /Lenda/);
  assert.match(L.rank(100, true), /Júnior/);
  assert.match(L.rank(9999, false), /Rollback/);
});
