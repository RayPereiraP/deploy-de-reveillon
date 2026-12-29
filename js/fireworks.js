/**
 * Sistema de partículas: fogos de artifício, confete e textos flutuantes ("+25").
 */
(function (root) {
  const COLORS = ['#FFD166', '#EF476F', '#06D6A0', '#4CC9F0', '#F72585', '#FFFFFF', '#B388FF'];

  class Particles {
    constructor() {
      this.items = [];
      this.texts = [];
    }

    burst(x, y, { count = 60, speed = 260, colors = COLORS, gravity = 160, life = 1.4, size = 3 } = {}) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        const v = speed * (0.4 + Math.random() * 0.6);
        this.items.push({
          x, y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          gravity, life, maxLife: life, size,
          color: Math.random() < 0.7 ? color : colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    sparkle(x, y, color) {
      this.burst(x, y, { count: 14, speed: 140, colors: [color, '#FFFFFF'], gravity: 300, life: 0.5, size: 2.5 });
    }

    floatText(x, y, text, color) {
      this.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
    }

    update(dt) {
      for (const p of this.items) {
        p.vy += p.gravity * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      }
      this.items = this.items.filter((p) => p.life > 0);

      for (const t of this.texts) {
        t.y -= 50 * dt;
        t.life -= dt;
      }
      this.texts = this.texts.filter((t) => t.life > 0);
    }

    draw(ctx) {
      for (const p of this.items) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.font = 'bold 20px system-ui, sans-serif';
      for (const t of this.texts) {
        ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    }

    clear() {
      this.items = [];
      this.texts = [];
    }
  }

  root.Particles = Particles;
})(window);
