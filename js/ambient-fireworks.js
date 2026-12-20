// 背景烟花：在 3D 场景中、圣诞树后方随机升起绽放，按远近有大小 / 亮度差别
import * as THREE from '../vendor/three.module.min.js?v=15';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const mixWhite = (c, t) => [
  c[0] + (1 - c[0]) * t,
  c[1] + (1 - c[1]) * t,
  c[2] + (1 - c[2]) * t,
];

export class AmbientFireworks {
  constructor(scene, camera, { lowPower = false } = {}) {
    this.scene = scene;
    this.camera = camera;
    this.lowPower = lowPower;
    this.enabled = true;
    this.palette = [];
    this.sparks = [];
    this.rockets = [];
    this.next = 1.0;
    this.max = lowPower ? 440 : 900;
    this._build();
  }

  _build() {
    const max = this.max;
    this._pos = new Float32Array(max * 3);
    this._col = new Float32Array(max * 3);
    this._size = new Float32Array(max);
    this._alpha = new Float32Array(max);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this._col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this._size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this._alpha, 1));
    geo.setDrawRange(0, 0);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, -8), 48);

    const mat = new THREE.ShaderMaterial({
      uniforms: { uPixelRatio: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uPixelRatio * (100.0 / max(1.0, -mv.z));
          vColor = aColor;
          vAlpha = aAlpha;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float glow = pow(1.0 - d, 1.9);
          float core = smoothstep(0.42, 0.0, d);
          vec3 col = vColor * (glow * 1.45 + core * 1.2);
          gl_FragColor = vec4(col, (glow * 1.0 + core * 0.7) * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 0.5;
    this._geo = geo;
    this._mat = mat;
    this._points = points;
    this.scene.add(points);
  }

  setPixelRatio(dpr) {
    this._mat.uniforms.uPixelRatio.value = dpr;
  }

  // 传入 0..255 的 RGB 数组列表
  setPalette(colors) {
    this.palette = (colors || []).map((c) => [c[0] / 255, c[1] / 255, c[2] / 255]);
  }

  setEnabled(on) {
    const next = !!on;
    if (next === this.enabled) return;
    this.enabled = next;
    if (next) {
      this.next = rand(0.4, 1.1);
    } else {
      this.rockets.length = 0;
    }
  }

  _toWorld(ndcX, ndcY, z) {
    const v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    v.sub(this.camera.position).normalize();
    const t = (z - this.camera.position.z) / v.z;
    return this.camera.position.clone().addScaledVector(v, t);
  }

  _addSpark(s) {
    if (this.sparks.length >= this.max) return;
    s.trailTimer = s.trail ? (s.trailTimer ?? rand(0, 0.03)) : 0;
    s.trailRate = s.trailRate || 0.04;
    s.tw = s.tw || 20;
    s.ph = s.ph || rand(0, TAU);
    s.dead = false;
    this.sparks.push(s);
  }

  _launch() {
    const pal = this.palette.length ? this.palette : [[1, 0.9, 0.7]];
    // 远近分布：远处更多，近处更少，z 越负越远
    const z = -(2.8 + Math.pow(Math.random(), 1.55) * 11.5);
    const nx = rand(-0.66, 0.66);
    const startY = rand(-0.22, -0.04);
    const endY = rand(0.32, 0.68);
    const p0 = this._toWorld(nx + rand(-0.08, 0.08), startY, z);
    const p1 = this._toWorld(nx + rand(-0.1, 0.1), endY, z);
    const gR = 8.5;
    const dy = Math.max(0.4, p0.y - p1.y);
    const vy = Math.sqrt(2 * gR * dy);
    const dur = vy / gR;
    const types = ['peony', 'peony', 'chrys', 'willow', 'ring', 'double', 'crackle'];
    this.rockets.push({
      x: p0.x, y: p0.y, z: p0.z,
      vx: (p1.x - p0.x) / dur,
      vy,
      gravity: gR,
      color: pick(pal),
      color2: pick(pal),
      type: pick(types),
      life: 0,
      trailTimer: 0,
    });
  }

  _explode(r) {
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360)
      * Math.max(1, this.camera.position.z - r.z);
    const low = this.lowPower;
    const base = r.color;
    const sec = r.color2;
    const nearK = Math.min(1, Math.max(0, (-r.z - 2.8) / 11.5));
    const R = halfH * (0.19 + 0.2 * nearK) * rand(0.85, 1.12);
    const drag = rand(1.5, 2.0);
    const v0 = R * drag;
    const g = halfH * rand(0.11, 0.2);
    const type = r.type;

    const emit = (n, o) => {
      const tilt = o.tilt || 0;
      const rot = o.rot || 0;
      const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      for (let i = 0; i < n; i++) {
        if (this.sparks.length >= this.max) return;
        let dx, dy, dz;
        if (o.ring) {
          const a = (i / n) * TAU + rand(-0.06, 0.06);
          const u = Math.cos(a), v = Math.sin(a);
          const rx = u, ry = v * cosT;
          dz = v * sinT;
          dx = rx * cosR - ry * sinR;
          dy = rx * sinR + ry * cosR;
        } else {
          const a = rand(0, TAU);
          dz = rand(-1, 1);
          const sp = Math.sqrt(Math.max(0, 1 - dz * dz));
          dx = Math.cos(a) * sp;
          dy = Math.sin(a) * sp;
        }
        const power = v0 * o.power * rand(0.78, 1.1);
        const depth = 0.8 + 0.2 * (dz * 0.5 + 0.5);
        const col = o.colors && o.colors.length > 1 && (i % o.alt === 0)
          ? o.colors[1] : o.colors[0];
        this._addSpark({
          x: r.x, y: r.y, z: r.z + dz * 0.8,
          vx: dx * power, vy: dy * power,
          gravity: o.gravity * rand(0.85, 1.15),
          drag: o.drag || drag,
          life: 0, maxLife: o.life * rand(0.82, 1.18),
          size: o.size * depth * rand(0.7, 1.25),
          color: col,
          alpha: (o.alpha ?? 1) * depth,
          trail: !!o.trail,
          trailRate: o.trailRate || 0.045,
          tw: o.tw || rand(14, 24),
          crackle: !!o.strobe,
        });
      }
    };

    const warm = [1, 0.84, 0.5];
    if (type === 'willow') {
      emit(low ? 22 : 34, {
        power: 0.95, life: 2.6, gravity: g * 1.6, drag: 1.35,
        size: low ? 2.7 : 3.2, trail: true, trailRate: 0.03, tw: rand(7, 12),
        colors: [warm, mixWhite(base, 0.3), base], alt: 4, alpha: 1,
      });
      emit(8, { power: 0.45, life: 1.2, gravity: g * 0.9, size: 2.5, trail: true, colors: [base] });
    } else if (type === 'ring') {
      const tilt = rand(0.35, 1.2);
      const rot = rand(0, TAU);
      emit(low ? 18 : 28, {
        ring: true, tilt, rot, power: 1, life: 1.45, gravity: g * 0.45, drag,
        size: 2.9, trail: true, trailRate: 0.06, colors: [base, base, sec], alt: 5,
      });
      emit(low ? 8 : 14, {
        power: 0.42, life: 1.1, gravity: g * 0.7, size: 2.5, trail: true,
        colors: [sec, mixWhite(sec, 0.3)], alt: 3,
      });
    } else if (type === 'chrys') {
      emit(low ? 26 : 40, {
        power: 1, life: 2.1, gravity: g * 1.3, drag: drag * 0.72,
        size: low ? 2.7 : 3.2, trail: true, trailRate: 0.032, tw: rand(10, 16),
        colors: [base, mixWhite(base, 0.25), sec], alt: 5,
      });
    } else if (type === 'double') {
      emit(low ? 22 : 34, {
        power: 1, life: 1.45, gravity: g, drag, size: 2.9, trail: true,
        colors: [base, mixWhite(base, 0.3), sec], alt: 4,
      });
      emit(low ? 12 : 20, {
        power: 0.5, life: 1.15, gravity: g * 0.8, drag: drag * 1.1,
        size: 2.6, trail: true, colors: [sec, mixWhite(sec, 0.35)], alt: 3,
      });
    } else if (type === 'crackle') {
      emit(low ? 26 : 44, {
        power: 1.05, life: 1.0, gravity: g * 1.1, drag: drag * 1.25,
        size: low ? 1.4 : 1.75, trail: false, strobe: true, tw: rand(30, 52),
        colors: [[1, 0.95, 0.82], base], alt: 3,
      });
    } else {
      // peony
      emit(low ? 24 : 38, {
        power: 1, life: 1.5, gravity: g, drag, size: low ? 2.7 : 3.2,
        trail: true, trailRate: 0.05, colors: [base, base, sec], alt: 4,
      });
    }

    // 爆心一点小亮星（不是大圆圈）
    this._addSpark({
      x: r.x, y: r.y, z: r.z, vx: 0, vy: 0, gravity: 0, drag: 0,
      life: 0, maxLife: 0.12, size: low ? 4.2 : 5.6,
      color: mixWhite(base, 0.65), alpha: 0.5, trail: false, tw: 0, flash: true,
    });
  }

  update(dt) {
    if (this.enabled) {
      this.next -= dt;
      if (this.next <= 0) {
        if (this.sparks.length < this.max * 0.7 && this.rockets.length < (this.lowPower ? 2 : 3)) {
          this._launch();
          if (Math.random() < 0.3) this._launch();
        }
        this.next = this.lowPower ? rand(2.4, 4.8) : rand(1.4, 2.9);
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life += dt;
      r.trailTimer -= dt;
      r.vy += r.gravity * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      this._addSpark({
        x: r.x, y: r.y, z: r.z, vx: 0, vy: 0, gravity: 0, drag: 0,
        life: 0, maxLife: 0.06, size: 3.2, color: [1, 0.95, 0.82], alpha: 1, trail: false,
      });
      if (r.trailTimer <= 0) {
        r.trailTimer = 0.024;
        this._addSpark({
          x: r.x + rand(-0.06, 0.06), y: r.y + rand(-0.06, 0.06), z: r.z,
          vx: rand(-0.35, 0.35), vy: rand(-0.9, -0.1), gravity: r.gravity * 0.2, drag: 2.4,
          life: 0, maxLife: rand(0.35, 0.75), size: rand(1.3, 1.9),
          color: mixWhite(r.color, 0.35), alpha: 0.9, trail: false, tw: rand(18, 34),
        });
      }
      if (r.vy >= 0 || r.life > 2.2) {
        this.rockets.splice(i, 1);
        this._explode(r);
      }
    }

    const len = this.sparks.length;
    for (let i = 0; i < len; i++) {
      const s = this.sparks[i];
      if (s.dead) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.dead = true;
        continue;
      }
      const f = Math.exp(-s.drag * dt);
      s.vx *= f;
      s.vy = s.vy * f + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.trail) {
        s.trailTimer -= dt;
        if (s.trailTimer <= 0 && this.sparks.length < this.max) {
          s.trailTimer = s.trailRate;
          this._addSpark({
            x: s.x + rand(-0.05, 0.05), y: s.y + rand(-0.05, 0.05), z: s.z,
            vx: s.vx * 0.08 + rand(-0.15, 0.15), vy: s.vy * 0.05 + rand(-0.3, 0.05),
            gravity: s.gravity * 0.35, drag: 2.6,
            life: 0, maxLife: rand(0.25, 0.55),
            size: s.size * rand(0.48, 0.7),
            color: s.color, alpha: s.alpha * 0.72, trail: false,
            tw: rand(20, 42), crackle: s.crackle,
          });
        }
      }
    }

    this._flush();
  }

  _flush() {
    const pos = this._pos;
    const col = this._col;
    const size = this._size;
    const alpha = this._alpha;
    const max = this.max;
    let n = 0;
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (s.dead) continue;
      if (n >= max) break;
      const t = s.life / s.maxLife;
      let a = s.flash
        ? (1 - t) * (1 - t)
        : (t < 0.58 ? 1 : Math.pow(1 - (t - 0.58) / 0.42, 1.25));
      let sizeK = 1;
      if (!s.flash) {
        if (s.crackle) {
          a *= Math.sin(s.life * 36 + s.ph) > -0.15 ? 1 : 0.1;
        } else if (s.tw > 0) {
          a *= 0.84 + 0.16 * Math.sin(s.life * s.tw + s.ph);
        }
        sizeK = 0.78 + 0.32 * (1 - t);
      }
      a *= s.alpha;
      if (a < 0.008) continue;
      const i3 = n * 3;
      pos[i3] = s.x;
      pos[i3 + 1] = s.y;
      pos[i3 + 2] = s.z;
      col[i3] = s.color[0];
      col[i3 + 1] = s.color[1];
      col[i3 + 2] = s.color[2];
      size[n] = s.size * sizeK;
      alpha[n] = a;
      this.sparks[n] = s;
      n++;
    }
    this.sparks.length = n;
    this._geo.setDrawRange(0, n);
    this._geo.attributes.position.needsUpdate = true;
    this._geo.attributes.aColor.needsUpdate = true;
    this._geo.attributes.aSize.needsUpdate = true;
    this._geo.attributes.aAlpha.needsUpdate = true;
  }
}
