// 全屏烟花：Canvas 2D 覆盖层，模拟真实礼花弹——升空拖尾、多种花型、余烬坠落、闪烁熄灭
const TAU = Math.PI * 2;

const PALETTES = {
  emerald: [
    [255, 214, 140],
    [255, 244, 220],
    [255, 92, 104],
    [96, 238, 150],
    [255, 140, 196],
    [150, 214, 255],
    [255, 178, 92],
  ],
  rose: [
    [255, 176, 210],
    [255, 120, 170],
    [255, 232, 242],
    [255, 214, 146],
    [200, 164, 255],
    [255, 150, 120],
    [255, 244, 220],
  ],
  ice: [
    [158, 218, 255],
    [112, 186, 255],
    [230, 246, 255],
    [255, 240, 202],
    [182, 166, 255],
    [130, 245, 220],
    [255, 255, 255],
  ],
};

const GOLD = [255, 198, 112];
const WARM_WHITE = [255, 238, 208];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const mixWhite = (c, t) => [
  Math.round(c[0] + (255 - c[0]) * t),
  Math.round(c[1] + (255 - c[1]) * t),
  Math.round(c[2] + (255 - c[2]) * t),
];

export class Fireworks {
  constructor(canvas, { lowPower = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lowPower = lowPower;
    this.themeKey = 'emerald';
    this.active = false;
    this.rockets = [];
    this.particles = [];
    this.raf = 0;
    this.last = 0;
    this.nextLaunch = 0;
    this.salvoTimer = 0;
    this.launchBurst = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.scale = 240;
    this.px = 1;
    this.gravity = 500;
    this.maxParticles = lowPower ? 1000 : 2200;
    this.fadeRate = lowPower ? 4.6 : 3.5;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && (this.active || this.rockets.length || this.particles.length)) {
        this._kick();
      }
    });
    this.resize();
  }

  get running() {
    return this.active;
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : 2);
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const short = Math.min(w, h);
    this.scale = short * 0.3;
    this.px = Math.min(1.35, Math.max(0.8, short / 780));
    this.gravity = h * 0.62;
  }

  setTheme(key) {
    this.themeKey = PALETTES[key] ? key : 'emerald';
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.launchBurst = 3; // 点一下立刻先连放三发
    this.nextLaunch = 0.05;
    this.salvoTimer = rnd(5, 8);
    this.last = 0;
    this._kick();
  }

  stop() {
    this.active = false;
    // 关闭时不再等新烟花升起：剩余火箭取消，已炸开的火星快速淡出
    this.rockets.length = 0;
    this.launchBurst = 0;
    for (const p of this.particles) {
      p.maxLife = Math.min(p.maxLife, p.life + rnd(0.2, 0.45));
    }
  }

  toggle() {
    if (this.active) this.stop();
    else this.start();
    return this.active;
  }

  _kick() {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame((t) => this._frame(t));
  }

  _pickType() {
    const r = Math.random();
    if (r < 0.20) return 'peony';
    if (r < 0.38) return 'chrys';
    if (r < 0.52) return 'willow';
    if (r < 0.64) return 'ring';
    if (r < 0.74) return 'palm';
    if (r < 0.85) return 'double';
    if (r < 0.94) return 'crackle';
    return 'pistil';
  }

  _launch() {
    if (this.particles.length > this.maxParticles * 0.82) return;
    const w = this.w;
    const h = this.h;
    const gR = this.gravity * 2.4;
    const startY = h + 8;
    const targetY = rnd(h * 0.1, h * 0.46);
    const vy = -Math.sqrt(2 * gR * (startY - targetY));
    const pal = PALETTES[this.themeKey] || PALETTES.emerald;
    const c1 = mixWhite(pick(pal), rnd(0, 0.22));
    const c2 = mixWhite(pick(pal), rnd(0, 0.12));
    const sx = rnd(w * 0.08, w * 0.92);
    this.rockets.push({
      x: sx,
      y: startY,
      px: sx,
      py: startY,
      vx: rnd(-w * 0.03, w * 0.03),
      vy,
      gravity: gR,
      color: WARM_WHITE,
      c1,
      c2,
      type: this._pickType(),
      sparkTimer: 0,
    });
  }

  // 在爆点生成一批星火
  _stars(r, n, color, o) {
    const low = this.lowPower;
    const count = Math.round(low ? n * 0.62 : n);
    const R = this.scale * o.radius;
    const drag = o.drag;
    const speed = R * drag;
    const G = this.gravity;
    const tilt = o.tilt || 0;
    const rot = o.rot || 0;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const cosR = Math.cos(rot), sinR = Math.sin(rot);
    const colors = o.colors || [color];
    for (let i = 0; i < count; i++) {
      let dx, dy, dz;
      if (o.ring) {
        const a = (i / count) * TAU + rnd(-0.05, 0.05);
        const u = Math.cos(a), v = Math.sin(a);
        const rx = u, ry = v * cosT;
        dz = v * sinT;
        dx = rx * cosR - ry * sinR;
        dy = rx * sinR + ry * cosR;
      } else {
        const a = rnd(0, TAU);
        dz = rnd(-1, 1);
        const sp = Math.sqrt(Math.max(0, 1 - dz * dz));
        dx = Math.cos(a) * sp;
        dy = Math.sin(a) * sp;
      }
      const power = speed * (o.speed || 1) * rnd(0.8, 1.08);
      const depth = 0.6 + 0.4 * (dz * 0.5 + 0.5); // 三维球面：靠前的更亮更大
      const col = (o.alt && i % o.alt === 0 && colors.length > 1)
        ? colors[1 + ((i / o.alt) | 0) % (colors.length - 1)]
        : colors[0];
      this.particles.push({
        x: r.x,
        y: r.y,
        px: r.x,
        py: r.y,
        vx: dx * power,
        vy: dy * power,
        life: 0,
        maxLife: rnd(o.life[0], o.life[1]),
        size: rnd(o.size[0], o.size[1]) * this.px * depth,
        r: col[0],
        g: col[1],
        b: col[2],
        alpha: (o.alpha ?? 0.82) * (0.72 + 0.28 * depth),
        drag: drag * rnd(0.94, 1.06),
        gravity: G * (o.gravity ?? 0.2) * rnd(0.85, 1.15),
        trail: o.trail !== false,
        tw: o.tw ?? rnd(14, 26),
        phase: rnd(0, TAU),
        strobe: !!o.strobe,
        fadePow: o.fadePow ?? 1.35,
        hot: o.hot ?? 0.14,
        finalPop: !!o.finalPop,
      });
    }
  }

  _explode(r) {
    const base = r.c1;
    const sec = r.c2;
    const type = r.type;

    // 爆心只有一点短促小亮星，不再画大圆圈
    this.particles.push({
      x: r.x, y: r.y, px: r.x, py: r.y, vx: 0, vy: 0,
      life: 0, maxLife: 0.08,
      size: 2.4 * this.px,
      r: 255, g: 248, b: 236,
      alpha: 0.32, drag: 0, gravity: 0, trail: false,
      tw: 0, phase: 0, strobe: false, fadePow: 1, hot: 0, flash: true,
    });

    if (type === 'willow') {
      this._stars(r, 64, GOLD, {
        radius: rnd(1.0, 1.3), drag: rnd(1.25, 1.5), speed: 1,
        life: [2.1, 3.1], size: [1.45, 2.1], gravity: rnd(0.34, 0.46),
        trail: true, tw: rnd(7, 12), hot: 0.1, alpha: 0.78,
        colors: [GOLD, mixWhite(base, 0.25), [255, 226, 168]], alt: 4,
      });
      this._stars(r, 12, mixWhite(base, 0.3), {
        radius: rnd(0.45, 0.62), drag: 1.8, speed: 1,
        life: [1.0, 1.5], size: [1.2, 1.7], gravity: 0.24, trail: true, tw: 18, hot: 0.1,
      });
    } else if (type === 'ring') {
      const tilt = rnd(0.35, 1.2);
      const rot = rnd(0, TAU);
      this._stars(r, 52, base, {
        ring: true, tilt, rot, radius: rnd(0.82, 1.02), drag: rnd(2.2, 2.6), speed: 1,
        life: [1.1, 1.6], size: [1.4, 1.95], gravity: rnd(0.12, 0.2),
        trail: true, tw: rnd(16, 24), hot: 0.12,
        colors: [base, mixWhite(base, 0.3), sec], alt: 5,
      });
      this._stars(r, 24, sec, {
        radius: rnd(0.35, 0.5), drag: 2.4, speed: 1,
        life: [0.8, 1.2], size: [1.1, 1.6], gravity: 0.16, trail: true, tw: 20, hot: 0.1,
      });
    } else if (type === 'chrys') {
      this._stars(r, 80, base, {
        radius: rnd(0.84, 1.08), drag: rnd(1.7, 2.0), speed: 1,
        life: [1.5, 2.3], size: [1.4, 2.05], gravity: rnd(0.26, 0.36),
        trail: true, tw: rnd(10, 16), hot: 0.12,
        colors: [base, mixWhite(base, 0.28), sec], alt: 4,
      });
      this._stars(r, 24, sec, {
        radius: rnd(0.32, 0.46), drag: 2.2, speed: 1,
        life: [0.85, 1.35], size: [1.15, 1.7], gravity: 0.2, trail: true, tw: 18, hot: 0.1,
      });
    } else if (type === 'palm') {
      this._stars(r, 15, mixWhite(base, 0.1), {
        radius: rnd(0.95, 1.18), drag: rnd(1.3, 1.6), speed: 1,
        life: [1.5, 2.1], size: [2.0, 2.8], gravity: rnd(0.3, 0.4),
        trail: true, tw: 12, hot: 0.2, alpha: 0.88,
        colors: [mixWhite(base, 0.1), GOLD], alt: 3,
      });
      this._stars(r, 26, sec, {
        radius: rnd(0.5, 0.75), drag: 1.9, speed: 1,
        life: [0.9, 1.4], size: [1.1, 1.6], gravity: 0.24, trail: true, tw: 20, hot: 0.12,
      });
    } else if (type === 'double' || type === 'pistil') {
      this._stars(r, 70, base, {
        radius: rnd(0.78, 1.0), drag: rnd(2.0, 2.3), speed: 1,
        life: [1.0, 1.65], size: [1.35, 1.95], gravity: rnd(0.18, 0.28),
        trail: true, tw: rnd(16, 24), hot: 0.14,
        colors: [base, mixWhite(base, 0.3), sec], alt: 5,
      });
      this._stars(r, 40, sec, {
        radius: rnd(0.38, 0.54), drag: 2.3, speed: 1,
        life: [0.85, 1.35], size: [1.3, 1.85], gravity: 0.18, trail: true,
        tw: 22, hot: 0.14, colors: [sec, mixWhite(sec, 0.35)], alt: 3,
      });
    } else if (type === 'crackle') {
      this._stars(r, 110, WARM_WHITE, {
        radius: rnd(0.6, 0.96), drag: rnd(2.25, 2.75), speed: 1,
        life: [0.55, 1.05], size: [0.95, 1.55], gravity: rnd(0.16, 0.26),
        trail: false, strobe: true, tw: 46, hot: 0.1, alpha: 0.9,
        colors: [WARM_WHITE, base, mixWhite(sec, 0.3)], alt: 3,
      });
    } else {
      // peony 牡丹
      this._stars(r, 84, base, {
        radius: rnd(0.74, 0.98), drag: rnd(2.0, 2.4), speed: 1,
        life: [1.0, 1.6], size: [1.3, 1.95], gravity: rnd(0.18, 0.28),
        trail: true, tw: rnd(16, 26), hot: 0.14,
        colors: [base, mixWhite(base, 0.32), sec], alt: 4,
      });
    }

    if (this.particles.length > this.maxParticles) {
      this.particles.splice(0, this.particles.length - this.maxParticles);
    }
  }

  _emitRocketSparks(r, dt) {
    r.sparkTimer -= dt;
    while (r.sparkTimer <= 0) {
      r.sparkTimer += 0.016;
      if (this.particles.length > this.maxParticles) break;
      const gold = Math.random() < 0.5;
      this.particles.push({
        x: r.x + rnd(-1.2, 1.2), y: r.y + rnd(-1.2, 1.2), px: r.x, py: r.y,
        vx: rnd(-26, 26) - r.vx * 0.15,
        vy: rnd(10, 60) - r.vy * 0.06,
        life: 0,
        maxLife: rnd(0.3, 0.75),
        size: rnd(0.9, 1.5) * this.px,
        r: gold ? 255 : 255, g: gold ? 214 : 244, b: gold ? 150 : 220,
        alpha: 0.85, drag: 1.8, gravity: this.gravity * 0.28,
        trail: false, tw: rnd(20, 36), phase: rnd(0, TAU),
        strobe: false, fadePow: 1.5, hot: 0.05,
      });
    }
  }

  _update(dt) {
    if (this.active) {
      if (this.launchBurst > 0) {
        this._launch();
        this.launchBurst -= 1;
        this.nextLaunch = rnd(0.08, 0.2);
      } else {
        this.nextLaunch -= dt;
        if (this.nextLaunch <= 0) {
          this._launch();
          if (Math.random() < 0.36) this._launch();
          this.nextLaunch = this.lowPower ? rnd(0.55, 1.0) : rnd(0.32, 0.68);
        }
        this.salvoTimer -= dt;
        if (this.salvoTimer <= 0) {
          this.salvoTimer = rnd(5.5, 9.5);
          this.launchBurst = this.lowPower ? 3 : 4 + ((Math.random() * 2) | 0);
        }
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.px = r.x;
      r.py = r.y;
      this._emitRocketSparks(r, dt);
      r.x += r.vx * dt;
      r.vy += r.gravity * dt;
      r.y += r.vy * dt;
      if (r.vy >= 0) {
        this.rockets.splice(i, 1);
        this._explode(r);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.px = p.x;
      p.py = p.y;
      if (p.drag > 0) {
        const f = Math.exp(-p.drag * dt);
        p.vx *= f;
        p.vy = p.vy * f + p.gravity * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  _draw(dt) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    // 用 destination-out 逐帧淡出上一帧，留下拖尾且保持背景透明
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-this.fadeRate * dt)).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 升空的礼花弹
    for (const r of this.rockets) {
      if (r.px !== r.x || r.py !== r.y) {
        ctx.beginPath();
        ctx.moveTo(r.px, r.py);
        ctx.lineTo(r.x, r.y);
        ctx.strokeStyle = 'rgba(255, 226, 180, 0.55)';
        ctx.lineWidth = 1.6 * this.px;
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 244, 220, 0.95)';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 1.9 * this.px, 0, TAU);
      ctx.fill();
    }

    // 星火：头部亮点 + 一小段拖尾线
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      let fade;
      if (p.flash) {
        fade = (1 - t) * (1 - t);
      } else {
        fade = Math.pow(1 - t, p.fadePow);
        if (p.strobe) {
          fade *= Math.sin(p.life * 46 + p.phase) > -0.1 ? 1 : 0.12;
        } else if (p.tw > 0) {
          fade *= 0.8 + 0.2 * Math.sin(p.life * p.tw + p.phase);
        }
      }
      const a = Math.max(0, Math.min(1, fade * p.alpha));
      if (a <= 0.01) continue;

      // 拖尾线
      if (p.trail) {
        const dx = p.x - p.px;
        const dy = p.y - p.py;
        if (dx * dx + dy * dy > 0.6) {
          ctx.strokeStyle = `rgba(${p.r},${p.g},${p.b},${(a * 0.62).toFixed(3)})`;
          ctx.lineWidth = p.size * (0.5 + 0.5 * (1 - t));
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }

      // 星体
      const radius = p.size * (0.42 + 0.58 * (1 - t));
      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, TAU);
      ctx.fill();

      // 刚炸开时的白热亮芯
      if (!p.flash && p.life < p.hot) {
        const heat = (1 - p.life / p.hot) * a;
        ctx.fillStyle = `rgba(255,255,255,${(heat * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 0.55, 0, TAU);
        ctx.fill();
      }
    }
  }

  _frame(now) {
    this.raf = 0;
    if (!this.last) this.last = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;

    this._update(dt);
    this._draw(dt);

    if (this.active || this.rockets.length || this.particles.length) {
      if (document.hidden) this.last = 0;
      this.raf = requestAnimationFrame((t) => this._frame(t));
    } else {
      this.ctx.clearRect(0, 0, this.w, this.h);
    }
  }
}
