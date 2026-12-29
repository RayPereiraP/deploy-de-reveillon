/**
 * Efeitos sonoros gerados na hora com a Web Audio API (nenhum arquivo de áudio).
 */
(function (root) {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('reveillon:muted') === '1';
  } catch (_) {
    /* navegador sem localStorage: segue com som ligado */
  }

  function context() {
    if (!ctx) {
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, { type = 'sine', volume = 0.15, delay = 0, slideTo = null } = {}) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noise(duration, volume = 0.2, delay = 0) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.value = volume;
    src.buffer = buffer;
    src.connect(gain).connect(ac.destination);
    src.start(ac.currentTime + delay);
  }

  const Sound = {
    unlock: () => context(),
    catchGood: (combo) => tone(520 + combo * 90, 0.12, { type: 'triangle' }),
    hit: () => tone(220, 0.35, { type: 'sawtooth', volume: 0.12, slideTo: 70 }),
    blocked: () => tone(880, 0.08, { type: 'square', volume: 0.06 }),
    power: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.12, { type: 'triangle', delay: i * 0.07 })),
    tick: () => tone(1200, 0.05, { type: 'square', volume: 0.05 }),
    gameOver: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, { type: 'sawtooth', volume: 0.08, delay: i * 0.18 })),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'triangle', delay: i * 0.12 })),
    firework: () => noise(0.5, 0.12),
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem('reveillon:muted', muted ? '1' : '0');
      } catch (_) {
        /* ignora */
      }
      return muted;
    },
  };

  root.Sound = Sound;
})(window);
