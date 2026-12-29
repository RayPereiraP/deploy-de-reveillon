/**
 * Deploy de Réveillon: loop do jogo, desenho no canvas, controles e telas.
 * Autora: Rayane Pereira
 */
(function () {
  const { ITEMS, GAME_DURATION } = window.Logic;
  const L = window.Logic;
  const Sound = window.Sound;

  const W = 400;
  const H = 640;
  const PLAYER_W = 64;
  const PLAYER_H = 56;
  const PLAYER_Y = H - 96;
  const ITEM_SIZE = 40;

  const now = new Date();
  const NEXT_YEAR = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();

  // ---------- elementos da página ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const hud = {
    score: $('hud-score'),
    lives: $('hud-lives'),
    clock: $('hud-clock'),
    combo: $('hud-combo'),
    powers: $('hud-powers'),
  };
  const overlay = $('overlay');
  const screens = { menu: $('screen-menu'), pause: $('screen-pause'), end: $('screen-end') };

  // ---------- canvas nítido em telas de alta densidade ----------
  function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupCanvas();

  // ---------- cenário desenhado uma vez só ----------
  const background = document.createElement('canvas');
  background.width = W;
  background.height = H;
  (function drawBackground() {
    const b = background.getContext('2d');
    const sky = b.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0B0B2B');
    sky.addColorStop(0.6, '#1B1452');
    sky.addColorStop(1, '#3A1C71');
    b.fillStyle = sky;
    b.fillRect(0, 0, W, H);

    // lua
    b.fillStyle = 'rgba(255, 244, 214, 0.9)';
    b.beginPath();
    b.arc(330, 90, 26, 0, Math.PI * 2);
    b.fill();
    b.fillStyle = '#12103A';
    b.beginPath();
    b.arc(342, 82, 24, 0, Math.PI * 2);
    b.fill();

    // prédios
    let x = 0;
    while (x < W) {
      const bw = 30 + Math.random() * 40;
      const bh = 60 + Math.random() * 120;
      b.fillStyle = '#100C2E';
      b.fillRect(x, H - 40 - bh, bw, bh);
      b.fillStyle = 'rgba(255, 214, 102, 0.55)';
      for (let wy = H - 40 - bh + 10; wy < H - 50; wy += 14) {
        for (let wx = x + 6; wx < x + bw - 8; wx += 10) {
          if (Math.random() < 0.35) b.fillRect(wx, wy, 4, 6);
        }
      }
      x += bw + 2;
    }
    // chão
    b.fillStyle = '#07061A';
    b.fillRect(0, H - 40, W, 40);
  })();

  const stars = Array.from({ length: 70 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (H * 0.55),
    r: Math.random() * 1.4 + 0.3,
    phase: Math.random() * Math.PI * 2,
  }));

  // ---------- estado ----------
  const particles = new window.Particles();
  let mode = 'menu'; // menu | playing | paused | win | over
  let state = L.createState();
  let elapsed = 0;
  let spawnTimer = 0;
  let items = [];
  let player = { x: W / 2 - PLAYER_W / 2, targetX: null };
  let keys = { left: false, right: false };
  let shake = 0;
  let lastTick = -1;
  let fireworkTimer = 0;
  let lastFrame = performance.now();

  let best = 0;
  try {
    best = Number(localStorage.getItem('reveillon:best')) || 0;
  } catch (_) {
    best = 0;
  }
  $('best-score').textContent = best;

  // ---------- telas ----------
  function show(screen) {
    Object.values(screens).forEach((el) => el.classList.add('hidden'));
    if (screen) {
      overlay.classList.remove('hidden');
      screens[screen].classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  }

  function startGame() {
    Sound.unlock();
    state = L.createState();
    elapsed = 0;
    spawnTimer = 0;
    items = [];
    lastTick = -1;
    particles.clear();
    player = { x: W / 2 - PLAYER_W / 2, targetX: null };
    mode = 'playing';
    show(null);
    updateHud();
  }

  function pause() {
    if (mode !== 'playing') return;
    mode = 'paused';
    show('pause');
  }

  function resume() {
    if (mode !== 'paused') return;
    mode = 'playing';
    lastFrame = performance.now();
    show(null);
  }

  function endGame(won) {
    mode = won ? 'win' : 'over';
    let bonus = 0;
    if (won) {
      bonus = L.victoryBonus(state);
      state.score += bonus;
      Sound.win();
    } else {
      Sound.gameOver();
      shake = 0.5;
    }

    const isRecord = state.score > best;
    if (isRecord) {
      best = state.score;
      try {
        localStorage.setItem('reveillon:best', String(best));
      } catch (_) {
        /* ignora */
      }
    }

    $('end-title').textContent = won ? `🎆 Feliz ${NEXT_YEAR}! 🎆` : '💥 Deploy falhou!';
    $('end-subtitle').textContent = won
      ? 'Deploy feito à meia-noite, sem derrubar a produção.'
      : `Os bugs venceram às ${L.clockText(elapsed)}.`;
    $('end-rank').textContent = L.rank(state.score, won);
    $('end-score').textContent = state.score;
    $('end-bonus').textContent = won ? `inclui +${bonus} de bônus pelas vidas que sobraram` : '';
    $('end-record').classList.toggle('hidden', !isRecord);
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    $('end-stats').innerHTML = [
      `☕ ${plural(state.caught.coffee, 'café', 'cafés')}`,
      `🚀 ${plural(state.caught.feature, 'feature', 'features')}`,
      `⭐ ${plural(state.caught.star, 'elogio', 'elogios')}`,
      `🐛 ${plural(state.caught.bug + state.caught.fire, 'bug tomado', 'bugs tomados')}`,
      `🔥 combo máximo x${state.bestCombo}`,
    ]
      .map((s) => `<li>${s}</li>`)
      .join('');
    $('best-score').textContent = best;

    setTimeout(() => show('end'), won ? 3000 : 900);
  }

  // ---------- HUD ----------
  function updateHud() {
    hud.score.textContent = state.score;
    const lives = L.clamp(state.lives, 0, L.MAX_LIVES);
    hud.lives.textContent = '❤️'.repeat(lives) + '🖤'.repeat(L.MAX_LIVES - lives);
    hud.clock.textContent = L.clockText(elapsed);
    hud.clock.classList.toggle('urgent', elapsed >= GAME_DURATION - 10 && mode === 'playing');
    hud.combo.textContent = state.combo > 1 ? `combo x${state.combo}` : '';
    const powers = [];
    if (elapsed < state.shieldUntil) powers.push(`🛡️ ${Math.ceil(state.shieldUntil - elapsed)}s`);
    if (elapsed < state.doubleUntil) powers.push(`💾 x2 ${Math.ceil(state.doubleUntil - elapsed)}s`);
    hud.powers.textContent = powers.join('  ');
  }

  // ---------- lógica por quadro ----------
  function spawnItem() {
    const type = L.pickItem(elapsed);
    const boost = ITEMS[type].speedBoost || 1;
    items.push({
      type,
      x: 10 + Math.random() * (W - ITEM_SIZE - 20),
      y: -ITEM_SIZE,
      w: ITEM_SIZE,
      h: ITEM_SIZE,
      speed: L.fallSpeed(elapsed) * boost * (0.85 + Math.random() * 0.3),
      wobble: Math.random() * Math.PI * 2,
    });
  }

  function update(dt) {
    if (mode === 'playing') {
      elapsed += dt;

      // contagem regressiva nos últimos 10 segundos
      const remaining = Math.ceil(GAME_DURATION - elapsed);
      if (remaining <= 10 && remaining > 0 && remaining !== lastTick) {
        lastTick = remaining;
        Sound.tick();
      }

      if (elapsed >= GAME_DURATION) {
        elapsed = GAME_DURATION;
        items = [];
        for (let i = 0; i < 4; i++) {
          setTimeout(() => {
            particles.burst(60 + Math.random() * (W - 120), 120 + Math.random() * 200);
            Sound.firework();
          }, i * 220);
        }
        endGame(true);
      }

      // movimento do jogador (teclado ou toque)
      const speed = 460;
      if (keys.left) player.x -= speed * dt;
      if (keys.right) player.x += speed * dt;
      if (player.targetX !== null && !keys.left && !keys.right) {
        player.x += (player.targetX - PLAYER_W / 2 - player.x) * Math.min(1, dt * 14);
      }
      player.x = L.clamp(player.x, 0, W - PLAYER_W);

      // novos itens
      spawnTimer -= dt * 1000;
      if (spawnTimer <= 0 && mode === 'playing') {
        spawnItem();
        spawnTimer = L.spawnInterval(elapsed);
      }

      // itens caindo e colisões
      const playerBox = { x: player.x, y: PLAYER_Y, w: PLAYER_W, h: PLAYER_H };
      for (const item of items) {
        item.y += item.speed * dt;
        item.wobble += dt * 4;
        if (!item.done && L.collides(playerBox, item)) {
          item.done = true;
          handleCatch(item);
        }
        if (item.y > H) item.done = true;
      }
      items = items.filter((i) => !i.done);

      updateHud();
    }

    if (mode === 'win' || (mode === 'menu' && Math.random() < 0.01)) {
      fireworkTimer -= dt;
      if (fireworkTimer <= 0) {
        particles.burst(50 + Math.random() * (W - 100), 80 + Math.random() * 240);
        if (mode === 'win') Sound.firework();
        fireworkTimer = mode === 'win' ? 0.3 : 2;
      }
    }

    shake = Math.max(0, shake - dt);
    particles.update(dt);
  }

  function handleCatch(item) {
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const outcome = L.applyCatch(state, item.type, elapsed);

    if (outcome.result === 'points') {
      Sound.catchGood(state.combo);
      particles.sparkle(cx, cy, '#FFD166');
      particles.floatText(cx, cy - 10, `+${outcome.gained}`, '#FFD166');
    } else if (outcome.result === 'power') {
      Sound.power();
      particles.sparkle(cx, cy, '#4CC9F0');
      particles.floatText(cx, cy - 10, ITEMS[item.type].label + '!', '#4CC9F0');
    } else if (outcome.result === 'blocked') {
      Sound.blocked();
      particles.sparkle(cx, cy, '#06D6A0');
      particles.floatText(cx, cy - 10, 'bloqueado! +5', '#06D6A0');
    } else {
      Sound.hit();
      shake = 0.3;
      particles.burst(cx, cy, { count: 24, speed: 180, colors: ['#EF476F', '#FF8FA3'], life: 0.6 });
      particles.floatText(cx, cy - 10, ITEMS[item.type].label + '!', '#EF476F');
      if (outcome.gameOver) {
        items = [];
        endGame(false);
      }
    }
  }

  // ---------- desenho ----------
  function draw(time) {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 12 * shake * 3, (Math.random() - 0.5) * 12 * shake * 3);

    ctx.drawImage(background, 0, 0);

    for (const s of stars) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time / 900 + s.phase));
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    particles.draw(ctx);

    // itens
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '34px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    for (const item of items) {
      ctx.save();
      ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
      ctx.rotate(Math.sin(item.wobble) * 0.2);
      ctx.fillText(ITEMS[item.type].emoji, 0, 0);
      ctx.restore();
    }

    if (mode === 'playing' || mode === 'paused' || mode === 'over') drawPlayer(time);

    // contagem regressiva gigante
    const remaining = Math.ceil(GAME_DURATION - elapsed);
    if (mode === 'playing' && remaining <= 10 && remaining > 0) {
      const frac = 1 - (GAME_DURATION - elapsed - (remaining - 1));
      ctx.globalAlpha = 0.25 + 0.35 * (1 - frac);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${150 + frac * 40}px system-ui, sans-serif`;
      ctx.fillText(String(remaining), W / 2, H / 2 - 40);
      ctx.globalAlpha = 1;
    }

    if (mode === 'win') {
      ctx.fillStyle = '#FFD166';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.shadowColor = '#F72585';
      ctx.shadowBlur = 20;
      ctx.fillText(String(NEXT_YEAR), W / 2, 140);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  function drawPlayer(time) {
    const cx = player.x + PLAYER_W / 2;
    const cy = PLAYER_Y + PLAYER_H / 2;

    if (elapsed < state.shieldUntil) {
      ctx.strokeStyle = 'rgba(76, 201, 240, 0.8)';
      ctx.fillStyle = 'rgba(76, 201, 240, 0.15)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 44 + Math.sin(time / 120) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (elapsed < state.doubleUntil) {
      ctx.shadowColor = '#FFD166';
      ctx.shadowBlur = 25;
    }

    ctx.font = '50px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💻', cx, cy);
    ctx.shadowBlur = 0;

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('você', cx, PLAYER_Y + PLAYER_H + 8);
  }

  function frame(time) {
    const dt = Math.min(0.05, (time - lastFrame) / 1000); // evita saltos se a aba travar
    lastFrame = time;
    if (mode !== 'paused') update(dt);
    draw(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- controles ----------
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = true;
    if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = true;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') mode === 'paused' ? resume() : pause();
    if ((e.key === 'Enter' || e.key === ' ') && (mode === 'menu' || ((mode === 'win' || mode === 'over') && !screens.end.classList.contains('hidden')))) {
      e.preventDefault();
      startGame();
    }
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = false;
    if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = false;
  });

  function pointerToGameX(e) {
    const rect = canvas.getBoundingClientRect();
    return ((e.clientX - rect.left) / rect.width) * W;
  }
  canvas.addEventListener('pointerdown', (e) => {
    player.targetX = pointerToGameX(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || e.buttons > 0) player.targetX = pointerToGameX(e);
  });
  canvas.addEventListener('pointerleave', () => {
    player.targetX = null;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  $('btn-start').addEventListener('click', startGame);
  $('btn-restart').addEventListener('click', startGame);
  $('btn-resume').addEventListener('click', resume);
  $('btn-pause').addEventListener('click', () => (mode === 'paused' ? resume() : pause()));

  const muteBtn = $('btn-mute');
  const refreshMute = () => (muteBtn.textContent = Sound.isMuted() ? '🔇' : '🔊');
  refreshMute();
  muteBtn.addEventListener('click', () => {
    Sound.toggleMute();
    refreshMute();
  });

  $('btn-share').addEventListener('click', async () => {
    const text = `🎆 Fiz ${state.score} pontos no Deploy de Réveillon (${L.rank(state.score, mode === 'win')}). Consegue me superar?`;
    const btn = $('btn-share');
    try {
      await navigator.clipboard.writeText(`${text} ${location.href}`);
      btn.textContent = '✅ Copiado!';
    } catch (_) {
      btn.textContent = '❌ Não deu para copiar';
    }
    setTimeout(() => (btn.textContent = '📋 Copiar resultado'), 1800);
  });

  show('menu');
  updateHud();

  // usado pelos testes automatizados de navegador
  window.__game = {
    get mode() { return mode; },
    get state() { return state; },
    get elapsed() { return elapsed; },
    skipTo(seconds) { elapsed = seconds; },
  };
})();
