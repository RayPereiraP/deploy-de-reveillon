/**
 * Regras do jogo, sem nada de tela.
 * Ficam separadas para poder ser testadas com Node (veja tests/logic.test.js).
 *
 * Autora: Rayane Pereira
 */
(function (root) {
  const GAME_DURATION = 60; // segundos de 23:59:00 até 00:00:00
  const MAX_LIVES = 3;
  const MAX_COMBO = 5;
  const POWER_UP_SECONDS = 6;

  /** Tudo que cai do céu. "good" soma pontos; "bad" tira vida; "power" dá um poder. */
  const ITEMS = {
    coffee:  { emoji: '☕', kind: 'good',  points: 10, label: 'Café' },
    feature: { emoji: '🚀', kind: 'good',  points: 25, label: 'Feature' },
    star:    { emoji: '⭐', kind: 'good',  points: 50, label: 'Elogio do cliente' },
    bug:     { emoji: '🐛', kind: 'bad',   points: 0,  label: 'Bug' },
    fire:    { emoji: '🔥', kind: 'bad',   points: 0,  label: 'Incêndio em produção', speedBoost: 1.35 },
    shield:  { emoji: '🛡️', kind: 'power', points: 0,  label: 'Code review', power: 'shield' },
    double:  { emoji: '💾', kind: 'power', points: 0,  label: 'Commit em dobro', power: 'double' },
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /** 0 no começo, 1 no último segundo: o jogo vai ficando mais difícil. */
  function difficulty(elapsed) {
    return clamp(elapsed / GAME_DURATION, 0, 1);
  }

  /** Intervalo entre um item e outro, em ms (vai diminuindo). */
  function spawnInterval(elapsed) {
    return 900 - 600 * difficulty(elapsed);
  }

  /** Velocidade de queda em px/s (vai aumentando). */
  function fallSpeed(elapsed) {
    return 170 + 260 * difficulty(elapsed);
  }

  /** Probabilidade de cada item aparecer, conforme o tempo passa. */
  function spawnWeights(elapsed) {
    const d = difficulty(elapsed);
    return {
      coffee: 40 - 15 * d,
      feature: 18,
      star: 4,
      bug: 22 + 18 * d,
      fire: 4 + 12 * d,
      shield: 3,
      double: 3,
    };
  }

  /** Sorteia um item usando os pesos. `random` pode ser trocado nos testes. */
  function pickItem(elapsed, random = Math.random) {
    const weights = spawnWeights(elapsed);
    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    let roll = random() * total;
    for (const [type, weight] of Object.entries(weights)) {
      roll -= weight;
      if (roll < 0) return type;
    }
    return 'coffee';
  }

  /** Colisão entre dois retângulos {x, y, w, h}, com uma margem para ser justo com o jogador. */
  function collides(a, b, padding = 8) {
    return (
      a.x + padding < b.x + b.w &&
      a.x + a.w - padding > b.x &&
      a.y + padding < b.y + b.h &&
      a.y + a.h - padding > b.y
    );
  }

  function createState() {
    return {
      score: 0,
      lives: MAX_LIVES,
      combo: 1,
      bestCombo: 1,
      caught: { coffee: 0, feature: 0, star: 0, bug: 0, fire: 0, shield: 0, double: 0 },
      shieldUntil: 0,
      doubleUntil: 0,
    };
  }

  /**
   * Aplica o efeito de pegar um item. Devolve o que aconteceu, para a tela mostrar.
   * `now` é o tempo de jogo em segundos.
   */
  function applyCatch(state, type, now) {
    const item = ITEMS[type];
    state.caught[type] += 1;

    if (item.kind === 'good') {
      const multiplier = state.combo * (now < state.doubleUntil ? 2 : 1);
      const gained = item.points * multiplier;
      state.score += gained;
      state.combo = Math.min(MAX_COMBO, state.combo + 1);
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      return { result: 'points', gained, multiplier };
    }

    if (item.kind === 'power') {
      if (item.power === 'shield') state.shieldUntil = now + POWER_UP_SECONDS;
      if (item.power === 'double') state.doubleUntil = now + POWER_UP_SECONDS;
      return { result: 'power', power: item.power };
    }

    // item ruim
    if (now < state.shieldUntil) {
      state.score += 5; // o code review pegou o bug a tempo
      return { result: 'blocked', gained: 5 };
    }
    state.lives -= 1;
    state.combo = 1;
    return { result: 'hit', gameOver: state.lives <= 0 };
  }

  /** Horário mostrado na tela: de 23:59:00 até 00:00:00. */
  function clockText(elapsed) {
    if (elapsed >= GAME_DURATION) return '00:00:00';
    const seconds = Math.floor(clamp(elapsed, 0, GAME_DURATION - 1));
    return `23:59:${String(seconds).padStart(2, '0')}`;
  }

  /** Bônus de vitória: cada vida que sobrou vale pontos extras. */
  function victoryBonus(state) {
    return state.lives * 100;
  }

  /** Título divertido conforme a pontuação final. */
  function rank(score, won) {
    if (!won) return 'Rollback em produção 😵';
    if (score >= 2500) return 'Lenda do Deploy 🏆';
    if (score >= 1500) return 'Sênior de Réveillon 🥂';
    if (score >= 800) return 'Pleno com Champanhe 🍾';
    return 'Júnior Sobrevivente 🎉';
  }

  const Logic = {
    GAME_DURATION,
    MAX_LIVES,
    MAX_COMBO,
    POWER_UP_SECONDS,
    ITEMS,
    clamp,
    difficulty,
    spawnInterval,
    fallSpeed,
    spawnWeights,
    pickItem,
    collides,
    createState,
    applyCatch,
    clockText,
    victoryBonus,
    rank,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
  else root.Logic = Logic;
})(typeof window !== 'undefined' ? window : globalThis);
