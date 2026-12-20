// 3D 粒子圣诞树 + 照片挂树场景（Three.js）
import * as THREE from '../vendor/three.module.min.js?v=15';
import { AmbientFireworks } from './ambient-fireworks.js?v=4';

// 主题：粒子配色 / 树顶星 / 柔光 / 背景 / UI 强调色
export const THEMES = {
  emerald: {
    name: '经典绿金',
    bodyClass: 'theme-emerald',
    palette: [
      [0.08, 0.85, 0.48],
      [0.18, 0.95, 0.62],
      [0.45, 1.0, 0.76],
      [1.0, 0.78, 0.38],
      [1.0, 0.93, 0.72],
    ],
    glow: 0x0f7f57,
    star: 0xffe9b8,
    snow: 0xe6efff,
    bg: ['#1a1738', '#0d1026', '#05060f'],
    css: { gold: '#ffd98c', goldStrong: '#ffbe5c' },
    fw: [
      [255, 214, 140], [255, 244, 220], [255, 92, 104],
      [96, 238, 150], [255, 140, 196], [150, 214, 255],
    ],
    land: {
      skyTop: '#05081c', skyMid: '#171848', skyLow: '#46387a', horizon: '#e98fa6',
      horizonGlow: '#ffc59c', star: '#e8ecff',
      aurora: ['rgba(70,240,175,', 'rgba(120,205,255,', 'rgba(255,220,150,'],
      mountainFar: '#494680', mountainFarBase: '#8a6a9a', mountainHaze: '#b98aa6',
      mountainSnow: '#f7d7e2', mountainGlow: '#ffb7be', mist: '#e3a2ae',
      mountainNear: '#252a62', mountainNearBase: '#3a3d7c', mountainNearSnow: '#c3ccf5',
      lakeTop: '#d694ac', lakeMid: '#6a5596', lakeDeep: '#12183c',
      groundTop: '#aebdea', groundMid: '#7385cf', groundLow: '#3c4a92', groundDeep: '#1b2457',
      shade: '#4d5dab',
      pineFar: '#1c2758', pineMid: '#101a44', pineNear: '#070d28',
      pineSnow: '#eaf0ff', pineSnowShade: '#8494d2',
      lantern: '#ffc57a', lanternCore: '#fff2cc',
    },
  },
  rose: {
    name: '粉白浪漫',
    bodyClass: 'theme-rose',
    palette: [
      [0.95, 0.30, 0.58],
      [1.0, 0.52, 0.75],
      [1.0, 0.78, 0.88],
      [1.0, 0.85, 0.58],
      [1.0, 0.95, 0.92],
    ],
    glow: 0x6b1d46,
    star: 0xffd7e6,
    snow: 0xffe9f2,
    bg: ['#35173a', '#160f26', '#08060f'],
    css: { gold: '#ffd0e2', goldStrong: '#ffa8c8' },
    fw: [
      [255, 176, 210], [255, 120, 170], [255, 232, 242],
      [255, 214, 146], [200, 164, 255], [255, 150, 120],
    ],
    land: {
      skyTop: '#12061f', skyMid: '#3a1650', skyLow: '#7d3568', horizon: '#ff9fbf',
      horizonGlow: '#ffd4c0', star: '#ffe9f4',
      aurora: ['rgba(255,150,210,', 'rgba(255,190,150,', 'rgba(200,150,255,'],
      mountainFar: '#6a3c74', mountainFarBase: '#a05f88', mountainHaze: '#d08aa4',
      mountainSnow: '#ffe0ea', mountainGlow: '#ffb0c8', mist: '#f0a3b8',
      mountainNear: '#3a1c4e', mountainNearBase: '#5a2e6a', mountainNearSnow: '#f0c4dc',
      lakeTop: '#ff9fbf', lakeMid: '#8a4a86', lakeDeep: '#210f38',
      groundTop: '#ddb5d3', groundMid: '#a97ab9', groundLow: '#653d7d', groundDeep: '#31184a',
      shade: '#7c4c92',
      pineFar: '#3a2058', pineMid: '#28123e', pineNear: '#180a2a',
      pineSnow: '#ffeaf2', pineSnowShade: '#b98ab8',
      lantern: '#ffcf8a', lanternCore: '#fff4d8',
    },
  },
  ice: {
    name: '冰蓝雪夜',
    bodyClass: 'theme-ice',
    palette: [
      [0.14, 0.62, 0.98],
      [0.38, 0.84, 1.0],
      [0.72, 0.95, 1.0],
      [0.72, 0.88, 1.0],
      [1.0, 1.0, 1.0],
    ],
    glow: 0x145a8a,
    star: 0xd6efff,
    snow: 0xf0f7ff,
    bg: ['#0f2344', '#091326', '#04060f'],
    css: { gold: '#bfe4ff', goldStrong: '#8ecbff' },
    fw: [
      [158, 218, 255], [112, 186, 255], [230, 246, 255],
      [255, 240, 202], [182, 166, 255], [130, 245, 220],
    ],
    land: {
      skyTop: '#020a1e', skyMid: '#0a2550', skyLow: '#1c4a82', horizon: '#8fc6f0',
      horizonGlow: '#ffe0b8', star: '#e6f4ff',
      aurora: ['rgba(120,220,255,', 'rgba(160,250,230,', 'rgba(190,170,255,'],
      mountainFar: '#31558a', mountainFarBase: '#6387b4', mountainHaze: '#8fb2d4',
      mountainSnow: '#eef8ff', mountainGlow: '#bfe4ff', mist: '#a8cbe8',
      mountainNear: '#17305c', mountainNearBase: '#2a4a7c', mountainNearSnow: '#c8e4ff',
      lakeTop: '#9fd0f2', lakeMid: '#3d6a9e', lakeDeep: '#081a3a',
      groundTop: '#b9d8f2', groundMid: '#82a6d6', groundLow: '#34528e', groundDeep: '#15264f',
      shade: '#446aa6',
      pineFar: '#17335c', pineMid: '#0e2244', pineNear: '#07142c',
      pineSnow: '#f0f8ff', pineSnowShade: '#7fa2d0',
      lantern: '#ffd08a', lanternCore: '#fff4da',
    },
  },
};

const TAU = Math.PI * 2;
const TREE_H = 7.2;
const TREE_R = 2.55;
const TREE_TURNS = 12.5;
const PHOTO_W = 0.94;
const PHOTO_H = 1.15;

const rand = (a, b) => a + Math.random() * (b - a);

function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function makeSoftDotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStarTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const glow = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  glow.addColorStop(0, 'rgba(255,246,214,0.95)');
  glow.addColorStop(0.22, 'rgba(255,224,150,0.5)');
  glow.addColorStop(0.55, 'rgba(255,204,120,0.14)');
  glow.addColorStop(1, 'rgba(255,204,120,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);
  g.translate(128, 128);
  g.shadowColor = 'rgba(255,226,160,0.9)';
  g.shadowBlur = 24;
  g.fillStyle = 'rgba(255,250,232,1)';
  g.beginPath();
  g.moveTo(0, -112);
  g.quadraticCurveTo(12, -12, 112, 0);
  g.quadraticCurveTo(12, 12, 0, 112);
  g.quadraticCurveTo(-12, 12, -112, 0);
  g.quadraticCurveTo(-12, -12, 0, -112);
  g.fill();
  g.shadowBlur = 0;
  g.beginPath();
  g.arc(0, 0, 14, 0, TAU);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 生成拍立得相框纹理（白边 + 下方小字）
function makePolaroidTexture(dataURL, caption, isVideo = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // 用 3 倍分辨率绘制拍立得贴图，放大查看时不糊
      const S = 3;
      const W = 256 * S;
      const H = 312 * S;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');

      // 相框
      const r = 12 * S;
      g.beginPath();
      g.moveTo(r, 0);
      g.arcTo(W, 0, W, H, r);
      g.arcTo(W, H, 0, H, r);
      g.arcTo(0, H, 0, 0, r);
      g.arcTo(0, 0, W, 0, r);
      g.closePath();
      const paper = g.createLinearGradient(0, 0, W, H);
      paper.addColorStop(0, '#fffdf6');
      paper.addColorStop(0.7, '#f6efe0');
      paper.addColorStop(1, '#e9dfcc');
      g.fillStyle = paper;
      g.fill();
      g.save();
      g.clip();

      // 图片区域：cover 裁剪
      const pad = 15 * S;
      const iw = W - pad * 2;
      const ih = 224 * S;
      const scale = Math.max(iw / img.width, ih / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      g.drawImage(img, pad + (iw - dw) / 2, pad + (ih - dh) / 2, dw, dh);

      // 图片内阴影
      g.strokeStyle = 'rgba(60,40,30,0.18)';
      g.lineWidth = 2 * S;
      g.strokeRect(pad, pad, iw, ih);

      // 视频封面：中间画一个播放标记
      if (isVideo) {
        const cx = W / 2;
        const cy = pad + ih / 2;
        g.fillStyle = 'rgba(8, 10, 24, 0.52)';
        g.beginPath();
        g.arc(cx, cy, 38 * S, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = 2.5 * S;
        g.stroke();
        g.fillStyle = '#fffdf8';
        g.beginPath();
        g.moveTo(cx - 10 * S, cy - 16 * S);
        g.lineTo(cx + 18 * S, cy);
        g.lineTo(cx - 10 * S, cy + 16 * S);
        g.closePath();
        g.fill();
      }

      // 底部题字
      g.fillStyle = '#8a7768';
      g.font = `italic ${20 * S}px Georgia, "Times New Roman", serif`;
      g.textBaseline = 'middle';
      g.fillText(caption, pad + 2 * S, H - 38 * S);

      g.fillStyle = '#c0a48a';
      g.font = `${11 * S}px system-ui, sans-serif`;
      g.textAlign = 'right';
      g.fillText('12 · 25', W - pad, H - 38 * S);
      g.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      resolve(tex);
    };
    img.onerror = reject;
    img.src = dataURL;
  });
}

function paintChristmasVillage(ctx, theme, w) {
  ctx.save();
  ctx.lineCap = 'round';
  const snow = '#' + theme.snow.toString(16).padStart(6, '0');
  const bulbs = ['#ffe2a6', '#db7270', '#8fd1ac', '#ffdfab'];

  // Two short swags frame the sky and leave the crown of the tree clear.
  for (const right of [false, true]) {
    ctx.save();
    if (right) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const strandY = x => 56 - x * 0.17 + 42 * Math.sin(Math.PI * x / 360);
    ctx.strokeStyle = '#4d584d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, strandY(0));
    for (let x = 2; x <= 360; x += 2) ctx.lineTo(x, strandY(x));
    ctx.stroke();
    for (let i = 0; i < 11; i++) {
      const x = 12 + i * 32;
      const y = strandY(x);
      ctx.fillStyle = '#486057';
      ctx.fillRect(x - 1.5, y, 3, 6);
      ctx.fillStyle = ctx.shadowColor = bulbs[i % bulbs.length];
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.ellipse(x, y + 9, 2.8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // Small timber houses on the outer slopes, with snowy eaves and lit windows.
  for (const [x, y, size] of [[108, 829, 0.73], [193, 847, 1.04],
                               [1052, 816, 0.70], [1138, 833, 0.92]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    const pool = ctx.createRadialGradient(0, 4, 1, 0, 4, 58);
    pool.addColorStop(0, '#ffd49940');
    pool.addColorStop(1, '#ffd49900');
    ctx.save();
    ctx.scale(1, 0.22);
    ctx.fillStyle = pool;
    ctx.fillRect(-60, -60, 120, 120);
    ctx.restore();
    ctx.fillStyle = '#583d43';
    ctx.fillRect(-30, -29, 60, 29);
    ctx.fillRect(14, -55, 7, 20);
    ctx.fillStyle = '#342e40';
    ctx.beginPath();
    ctx.moveTo(-36, -29);
    ctx.lineTo(-3, -56);
    ctx.lineTo(36, -29);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-36, -29);
    ctx.lineTo(-3, -56);
    ctx.lineTo(36, -29);
    ctx.strokeStyle = snow;
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const windowX of [-20, 9]) {
      ctx.shadowBlur = 10;
      ctx.fillStyle = ctx.shadowColor = '#ffc77c';
      ctx.fillRect(windowX, -21, 10, 12);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#745043';
      ctx.fillRect(windowX + 4, -21, 1.5, 12);
      ctx.fillRect(windowX, -16, 10, 1.5);
    }
    ctx.restore();
  }
  ctx.restore();
}


function makeWinterSky(theme) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 1280;
  const h = canvas.height = 960;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, theme.bg[2]);
  sky.addColorStop(0.52, theme.bg[0]);
  sky.addColorStop(1, theme.bg[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Translucent curtains of light, brightest along their lower edge.
  for (let x = 0; x < w; x += 2) {
    const t = x / w;
    const y = h * (0.36 + 0.12 * Math.sin(5.7 * t) + 0.045 * Math.sin(14 * t));
    const light = ctx.createLinearGradient(0, y - 205, 0, y + 24);
    light.addColorStop(0, 'transparent');
    light.addColorStop(0.82, '#' + theme.glow.toString(16).padStart(6, '0'));
    light.addColorStop(0.90, theme.css.gold);
    light.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.13 + 0.07 * Math.sin(37 * t) + 0.025 * Math.sin(147 * t);
    ctx.fillStyle = light;
    ctx.fillRect(x, y - 205, 2, 229);
  }
  ctx.globalAlpha = 1;
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer ? theme.bg[2] : theme.bg[1];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) {
      const ridge = h * (0.76 + 0.08 * layer) + 22 * Math.sin(x / 128 + layer)
        + 9 * Math.sin(x / 43) + 5 * Math.sin(x / 23);
      ctx.lineTo(x, ridge);
      if (layer && x % 8 === 0) {
        const height = 8 + 12 * (1 + Math.sin(x * 2.3));
        ctx.lineTo(x - 5, ridge + 2);
        ctx.lineTo(x, ridge - height);
        ctx.lineTo(x + 5, ridge + 2);
        ctx.lineTo(x, ridge);
      }
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  paintChristmasVillage(ctx, theme, w);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class TreeScene {
  constructor(canvas, { lowPower = false } = {}) {
    this.canvas = canvas;
    this.lowPower = lowPower;
    this.isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;

    this.progress = 1;        // 0 = 圣诞树，1 = 星河
    this.targetProgress = 0;  // 打开时从星河聚成树
    this.rotation = 0;
    this.rotationTarget = 0;
    this.autoRotate = true;
    this.paused = false;
    this.time = 0;
    this.themeKey = 'emerald';
    this.theme = THEMES.emerald;

    this.photos = [];
    this.selected = null;
    this.photoToken = 0;
    this.pickCursor = 0;
    this.wallMode = false; // 照片墙：所有照片在镜头前横排

    this._init();
    this._buildParticles();
    this._buildStars();
    this._buildSnow();
    this._buildExtras();
    this.ambient = new AmbientFireworks(this.scene, this.camera, { lowPower });
    this.ambient.setPalette(THEMES.emerald.fw);
    this.setTheme('emerald');
    this._bindResize();
    this.resize();
  }

  _init() {
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.camera.position.set(0, 1.0, 11.8);
    this.camera.lookAt(0, 0.25, 0);

    this._frontDir = new THREE.Vector3();
    this._frontPos = new THREE.Vector3();
  }

  _buildParticles() {
    const count = this.lowPower ? 13000 : 26000;
    const tree = new Float32Array(count * 3);
    const galaxy = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    // 每个粒子记录「角色」(0-2 树体色、3 金色灯、4 暖白灯) 与亮度，切换主题时重算颜色
    const meta = new Float32Array(count * 2);
    const palette = THEMES.emerald.palette;
    const pickRole = () => {
      const r = Math.random();
      if (r < 0.30) return 0;
      if (r < 0.56) return 1;
      if (r < 0.70) return 2;
      if (r < 0.87) return 3;
      return 4;
    };

    const tilt = 0.58;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const roll = Math.random();
      let x, y, z, isLight = false;

      if (roll < 0.62) {
        // 螺旋树表面
        const t = (i / count) * 0.94 + Math.random() * 0.06;
        const ang = t * TREE_TURNS * TAU + rand(-0.16, 0.16);
        const r = TREE_R * (1 - t) * rand(0.9, 1.03) + 0.06;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = -TREE_H / 2 + t * TREE_H + rand(-0.06, 0.06);
      } else if (roll < 0.9) {
        // 树体内部填充
        const t = Math.pow(Math.random(), 0.78);
        const ang = Math.random() * TAU;
        const r = TREE_R * (1 - t) * Math.sqrt(Math.random()) * 0.92;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = -TREE_H / 2 + t * TREE_H;
      } else {
        // 金色灯带
        isLight = true;
        const t = Math.pow(Math.random(), 0.9);
        const ang = t * TREE_TURNS * TAU * 0.85 + 0.6 + rand(-0.08, 0.08);
        const r = TREE_R * (1 - t) * 1.03 + 0.05;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = -TREE_H / 2 + t * TREE_H;
      }

      tree[i3] = x;
      tree[i3 + 1] = y;
      tree[i3 + 2] = z;

      // 星河（三臂旋涡 + 光晕）
      let gx, gy, gz;
      if (Math.random() < 0.8) {
        const gr = Math.pow(Math.random(), 0.62) * 5.5;
        const arm = (i % 3) * (TAU / 3);
        const ga = arm + gr * 1.05 + rand(-0.42, 0.42);
        gx = Math.cos(ga) * gr + rand(-0.22, 0.22);
        const gz0 = Math.sin(ga) * gr + rand(-0.22, 0.22);
        const gy0 = rand(-0.42, 0.42) * Math.exp(-gr * 0.32);
        gy = gy0 * cosT - gz0 * sinT;
        gz = gy0 * sinT + gz0 * cosT;
      } else {
        const rr = rand(2.4, 6.4);
        const th = Math.random() * TAU;
        const ph = Math.acos(rand(-1, 1));
        gx = Math.sin(ph) * Math.cos(th) * rr;
        gy = Math.cos(ph) * rr * 0.7;
        gz = Math.sin(ph) * Math.sin(th) * rr;
      }
      galaxy[i3] = gx;
      galaxy[i3 + 1] = gy + 0.15;
      galaxy[i3 + 2] = gz;

      // 颜色 & 大小
      const role = isLight ? (Math.random() < 0.55 ? 3 : 4) : pickRole();
      const bright = rand(0.72, 1.08);
      meta[i * 2] = role;
      meta[i * 2 + 1] = bright;
      const col = palette[role];
      colors[i3] = Math.min(1, col[0] * bright);
      colors[i3 + 1] = Math.min(1, col[1] * bright);
      colors[i3 + 2] = Math.min(1, col[2] * bright);

      if (isLight) sizes[i] = rand(1.25, 2.15);
      else if (roll > 0.86) sizes[i] = rand(0.95, 1.3);
      else sizes[i] = rand(0.42, 0.95);
      phases[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(tree, 3)); // 占位，实际用 aTree
    geo.setAttribute('aTree', new THREE.BufferAttribute(tree, 3));
    geo.setAttribute('aGalaxy', new THREE.BufferAttribute(galaxy, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 12);

    this.pointsMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: this.progress },
        uPixelRatio: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aTree;
        attribute vec3 aGalaxy;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uProgress;
        uniform float uPixelRatio;
        varying vec3 vColor;

        void main() {
          vec3 pos = mix(aTree, aGalaxy, uProgress);

          // 树状态下轻轻摇曳
          float sway = (1.0 - uProgress) * 0.03;
          pos.x += sin(uTime * 0.9 + aPhase * 6.283 + pos.y * 0.8) * sway;
          pos.z += cos(uTime * 0.7 + aPhase * 6.283 + pos.y * 0.8) * sway;

          // 散开时星河流转
          float ang = uProgress * (0.55 + length(pos.xz) * 0.05);
          float c = cos(ang);
          float s = sin(ang);
          pos.xz = mat2(c, -s, s, c) * pos.xz;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;

          float twinkle = 0.62 + 0.38 * sin(uTime * 2.1 + aPhase * 6.283);
          gl_PointSize = aSize * uPixelRatio * (68.0 / max(1.0, -mv.z)) * (0.82 + 0.32 * twinkle);

          vColor = aColor * (0.72 + 0.58 * twinkle);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          float core = smoothstep(0.16, 0.0, d);
          vec3 col = vColor * (glow * 0.72 + core * 1.05);
          gl_FragColor = vec4(col, (glow * 0.72 + core * 0.55));
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.particleCount = count;
    this.particleMeta = meta;

    const points = new THREE.Points(geo, this.pointsMaterial);
    points.frustumCulled = false;
    points.renderOrder = 1;
    this.treeGroup.add(points);
    this.points = points;
  }

  _buildStars() {
    const count = this.lowPower ? 420 : 700;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = rand(18, 42);
      const th = Math.random() * TAU;
      const y = rand(-10, 22);
      const rr = Math.sqrt(Math.max(0, r * r - y * y * 0.4));
      pos[i3] = Math.cos(th) * rr;
      pos[i3 + 1] = y;
      pos[i3 + 2] = Math.sin(th) * rr - 6;
      const tone = Math.random();
      if (tone > 0.8) c.set('#ffd9a0');
      else if (tone > 0.55) c.set('#bcd6ff');
      else c.set('#ffffff');
      const b = rand(0.35, 0.95);
      col[i3] = c.r * b;
      col[i3 + 1] = c.g * b;
      col[i3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: makeSoftDotTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(geo, mat);
    stars.frustumCulled = false;
    stars.renderOrder = 0;
    this.stars = stars;
    this.scene.add(stars);
  }

  _buildSnow() {
    // 三层雪：远处树后细雪、中景飘雪、镜头前大朵近雪，形成前后层次
    const layers = [
      {
        count: this.lowPower ? 150 : 280, z: [-13, -4],
        size: 0.09, opacity: 0.5, speed: [0.3, 0.7], sway: [0.12, 0.3], render: 0.7,
      },
      {
        count: this.lowPower ? 100 : 190, z: [-4, 3],
        size: 0.15, opacity: 0.68, speed: [0.5, 1.0], sway: [0.18, 0.42], render: 3,
      },
      {
        count: this.lowPower ? 34 : 64, z: [3, 8.5],
        size: 0.21, opacity: 0.46, speed: [0.9, 1.6], sway: [0.25, 0.55], render: 4,
      },
    ];
    this.snowLayers = [];
    for (const cfg of layers) {
      const pos = new Float32Array(cfg.count * 3);
      const data = [];
      for (let i = 0; i < cfg.count; i++) {
        const i3 = i * 3;
        pos[i3] = rand(-13, 13);
        pos[i3 + 1] = rand(-6.5, 11);
        pos[i3 + 2] = rand(cfg.z[0], cfg.z[1]);
        data.push({
          v: rand(cfg.speed[0], cfg.speed[1]),
          phase: rand(0, TAU),
          amp: rand(cfg.sway[0], cfg.sway[1]),
          x: pos[i3],
          z: pos[i3 + 2],
        });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        size: cfg.size,
        map: makeSoftDotTexture(),
        color: 0xe6efff,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false,
        depthTest: false,
        blending: THREE.NormalBlending,
        sizeAttenuation: true,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      points.renderOrder = cfg.render;
      this.scene.add(points);
      this.snowLayers.push({ points, mat, data, cfg });
    }
  }

  _buildExtras() {
    // 树身柔光
    const glowMat = new THREE.SpriteMaterial({
      map: makeSoftDotTexture(),
      color: 0x0f7f57,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(0, 0.7, -1.2);
    glow.scale.set(8.5, 9.5, 1);
    glow.renderOrder = 0;
    this.treeGroup.add(glow);
    this.glow = glow;

    // 树顶星
    const starMat = new THREE.SpriteMaterial({
      map: makeStarTexture(),
      color: 0xffe9b8,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const star = new THREE.Sprite(starMat);
    star.position.set(0, TREE_H / 2 + 0.58, 0);
    star.scale.set(1.75, 1.75, 1);
    star.renderOrder = 4;
    this.treeGroup.add(star);
    this.star = star;
  }

  setTheme(key) {
    const theme = THEMES[key] || THEMES.emerald;
    this.themeKey = THEMES[key] ? key : 'emerald';
    this.theme = theme;

    const colors = this.points.geometry.attributes.aColor;
    const arr = colors.array;
    const meta = this.particleMeta;
    for (let i = 0; i < this.particleCount; i++) {
      const c = theme.palette[meta[i * 2] | 0];
      const b = meta[i * 2 + 1];
      arr[i * 3] = Math.min(1, c[0] * b);
      arr[i * 3 + 1] = Math.min(1, c[1] * b);
      arr[i * 3 + 2] = Math.min(1, c[2] * b);
    }
    colors.needsUpdate = true;

    this._refreshBackground();
    this.glow.material.color.setHex(theme.glow);
    this.star.material.color.setHex(theme.star);
    for (const layer of this.snowLayers) layer.mat.color.setHex(theme.snow);
    this.ambient?.setPalette(theme.fw);
  }

  _refreshBackground() {
    if (this._bgTheme === this.themeKey && this.scene.background) return;
    this._bgTheme = this.themeKey;
    this.scene.background?.dispose();
    this.scene.background = makeWinterSky(this.theme);
  }

  setAmbientFireworks(on) {
    this.ambient?.setEnabled(on);
  }

  _bindResize() {
    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 220));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onResize);
    }
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    const aspect = w / h;
    this._aspect = aspect;
    const dist = aspect < 0.72 ? 15.2 : aspect < 0.95 ? 13.4 : aspect < 1.35 ? 12.2 : 11.6;
    this.camera.position.set(0, 1.05, dist);
    this.camera.lookAt(0, aspect < 0.95 ? -0.1 : 0.2, 0);
    this.camera.updateProjectionMatrix();
    this._refreshBackground();

    if (this.pointsMaterial) {
      this.pointsMaterial.uniforms.uPixelRatio.value = dpr;
    }
    this.ambient?.setPixelRatio(dpr);
  }

  // ---------- 照片 ----------
  async loadPhotos(rawItems) {
    const token = ++this.photoToken;
    const list = Array.isArray(rawItems) ? rawItems : [];
    for (const p of this.photos) {
      this.scene.remove(p.sprite);
      p.sprite.material.map.dispose();
      p.sprite.material.dispose();
    }
    this.photos = [];
    this.selected = null;
    this.pickCursor = 0;

    const n = list.length;
    // 照片多时整体缩小，避免在树上互相遮挡
    this._photoScale = n <= 8 ? 1 : Math.max(0.5, Math.sqrt(8 / n));
    await Promise.all(list.map(async (raw, i) => {
      const item = typeof raw === 'string' ? { src: raw } : raw || {};
      let tex;
      try {
        tex = await makePolaroidTexture(item.src, item.caption || 'Winter lights', !!item.video);
      } catch {
        return;
      }
      if (token !== this.photoToken) {
        tex.dispose();
        return;
      }
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0.93,
      });
      const tilt = rand(-0.11, 0.11);
      mat.rotation = tilt;
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(PHOTO_W * this._photoScale, PHOTO_H * this._photoScale, 1);
      sprite.renderOrder = 2;

      // 越往下照片越多（三角分布），并贴着树冠表面错落悬挂
      const u = (i + 0.5) / n;
      const t = 0.06 + 0.8 * (1 - Math.sqrt(1 - u));
      const ang = i * 2.39996 + Math.PI * 0.45;
      const r = TREE_R * (1 - t) * 1.0 + 0.05;
      const basePos = new THREE.Vector3(
        Math.cos(ang) * r,
        -TREE_H / 2 + t * TREE_H,
        Math.sin(ang) * r
      );
      sprite.position.copy(basePos);

      const photo = {
        sprite,
        basePos,
        t,
        radius: r,
        tilt,
        bobPhase: rand(0, TAU),
        sideOffset: rand(-0.12, 0.12),
        url: item.src,
        isVideo: !!item.video,
        videoSrc: item.video ? item.videoSrc || item.src : '',
      };
      photo.albumIndex = i;
      this.photos.push(photo);
      this.photos.sort((a, b) => a.albumIndex - b.albumIndex);
      this.scene.add(sprite);
    }));
  }

  selectIndex(index) {
    if (!this.photosShown || index < 0 || index >= this.photos.length) return;
    this.selected = this.photos[index];
  }

  clearSelection() {
    this.selected = null;
  }

  // 捏合手势：依次拿起下一张照片
  get photosShown() {
    return this.wallMode || this.targetProgress === 0;
  }

  pickNext() {
    if (!this.photosShown) return;
    if (!this.photos.length) return;
    const i = this.pickCursor % this.photos.length;
    this.pickCursor = (i + 1) % this.photos.length;
    this.selected = this.photos[i];
  }

  // 触摸/鼠标：找一个屏幕距离最近的相框
  pickAt(clientX, clientY, radiusPx = 64) {
    if (!this.photosShown || !this.photos.length) return -1;
    const rect = this.canvas.getBoundingClientRect();
    let best = -1;
    let bestD = radiusPx;
    const v = new THREE.Vector3();
    this.photos.forEach((p, i) => {
      v.copy(p.sprite.position).project(this.camera);
      const sx = rect.left + (v.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
      const d = Math.hypot(sx - clientX, sy - clientY);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  // ---------- 每帧更新 ----------
  update(dt) {
    dt = Math.min(dt, 0.05);
    if (!this.paused) {
      this.time += dt;

      // 自动缓慢旋转
      if (this.autoRotate) this.rotationTarget += dt * 0.16;
      this.rotation = damp(this.rotation, this.rotationTarget, 5.5, dt);

      // 聚树 / 散开
      this.progress = damp(this.progress, this.targetProgress, 2.2, dt);
      this.pointsMaterial.uniforms.uTime.value = this.time;
      this.pointsMaterial.uniforms.uProgress.value = this.progress;
      this.treeGroup.rotation.y = this.rotation;

      // 顶星呼吸
      const pulse = 1.75 * (1 + 0.09 * Math.sin(this.time * 2.4));
      this.star.scale.set(pulse, pulse, 1);
      const starOpacity = 0.75 + 0.25 * Math.sin(this.time * 2.4 + 0.6);
      this.star.material.opacity = starOpacity * (1 - this.progress);

      // 背景星星缓慢转动
      this.stars.rotation.y = this.time * 0.012;

      // 三层下雪
      for (const layer of this.snowLayers) {
        const pos = layer.points.geometry.attributes.position;
        const data = layer.data;
        const zr = layer.cfg.z;
        for (let i = 0; i < data.length; i++) {
          const d = data[i];
          let y = pos.getY(i) - d.v * dt;
          if (y < -7) {
            y = 11.2;
            d.x = rand(-13, 13);
            d.z = rand(zr[0], zr[1]);
            pos.setZ(i, d.z);
          }
          d.x += (0.1 + d.v * 0.14) * dt;
          if (d.x > 13) d.x -= 26;
          pos.setX(i, d.x + Math.sin(this.time * 0.55 + d.phase) * d.amp);
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }

      // 背景自动烟花（树后方，有远有近）
      this.ambient?.update(dt);

      // 照片位置 / 缩放动画
      if (this.photos.length) {
        const c = Math.cos(this.rotation);
        const s = Math.sin(this.rotation);
        this.camera.getWorldDirection(this._frontDir);
        this._frontPos
          .copy(this.camera.position)
          .addScaledVector(this._frontDir, 3.15);
        this._frontPos.y -= 0.12;

        // 照片墙布局：在镜头前把全部照片横向排成一排，自动按屏幕宽度缩放间距
        let wallCenter = null;
        let wallRight = null;
        let wallSpacing = 0;
        let wallScale = 1;
        let columns = this.photos.length;
        let rows = 1;
        if (this.wallMode) {
          const dist = 6.0;
          wallRight = new THREE.Vector3()
            .crossVectors(this._frontDir, this.camera.up)
            .normalize();
          wallCenter = this.camera.position
            .clone()
            .addScaledVector(this._frontDir, dist);
          wallCenter.y -= 0.12;
          const vh =
            2 * Math.tan(((this.camera.fov * Math.PI) / 180) / 2) * dist;
          const vw = vh * this.camera.aspect;
          const n = this.photos.length;
          columns = Math.min(n, Math.max(2, Math.ceil(Math.sqrt(n * this.camera.aspect))));
          rows = Math.ceil(n / columns);
          wallSpacing = Math.min(1.55, vw * 0.82 / columns, vh * 0.65 / (rows * 1.2));
          const photoW = Math.min(1.18, wallSpacing * 0.95);
          wallScale = photoW / PHOTO_W;
        }

        const lambda = 6.5;
        const nPhotos = this.photos.length;
        this.photos.forEach((p, i) => {
          const isSel = p === this.selected;
          let tx, ty, tz, ts, tiltT, op;
          if (isSel) {
            tx = this._frontPos.x + p.sideOffset;
            ty = this._frontPos.y + Math.sin(this.time * 1.4) * 0.02;
            tz = this._frontPos.z;
            ts = 1.62;
            tiltT = 0;
            op = 1;
          } else if (this.wallMode) {
            const row = Math.floor(i / columns);
            const rowSize = Math.min(columns, nPhotos - row * columns);
            const off = (i % columns - (rowSize - 1) / 2) * wallSpacing;
            tx = wallCenter.x + wallRight.x * off;
            ty =
              wallCenter.y + ((rows - 1) / 2 - row) * wallSpacing * 1.2 +
              wallRight.y * off +
              Math.sin(this.time * 0.9 + p.bobPhase) * 0.02;
            tz = wallCenter.z + wallRight.z * off;
            ts = wallScale;
            tiltT = i % 2 ? 0.035 : -0.035;
            op = 0.97;
          } else {
            tx = p.basePos.x * c + p.basePos.z * s;
            tz = -p.basePos.x * s + p.basePos.z * c;
            ty = p.basePos.y + Math.sin(this.time * 1.1 + p.bobPhase) * 0.055;
            // 越往上略小；转到树后方时逐渐缩小，形成远近层次
            const heightK = 1 - 0.16 * Math.min(1, Math.max(0, (p.t - 0.06) / 0.8));
            const depthN = Math.min(1, Math.max(-1, tz / Math.max(0.6, p.radius)));
            const depthK = 0.82 + 0.18 * (depthN * 0.5 + 0.5);
            ts = (this.photosShown ? 1 : 0.06) * this._photoScale * heightK * depthK;
            tiltT = p.tilt;
            op = this.photosShown ? 0.93 : 0;
          }
          p.sprite.position.x = damp(p.sprite.position.x, tx, lambda, dt);
          p.sprite.position.y = damp(p.sprite.position.y, ty, lambda, dt);
          p.sprite.position.z = damp(p.sprite.position.z, tz, lambda, dt);
          p.sprite.scale.x = damp(p.sprite.scale.x, PHOTO_W * ts, lambda, dt);
          p.sprite.scale.y = damp(p.sprite.scale.y, PHOTO_H * ts, lambda, dt);
          p.sprite.material.rotation = damp(p.sprite.material.rotation, tiltT, lambda, dt);
          p.sprite.material.opacity = damp(p.sprite.material.opacity, op, lambda, dt);
          p.sprite.visible = this.photosShown || p.sprite.material.opacity > 0.012;
          p.sprite.renderOrder = isSel ? 9 : 2;
        });
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  setMorph(target) {
    this.targetProgress = target;
    this.setPhotoWall(false);
  }

  setPhotoWall(on) {
    this.wallMode = !!on;
    this.clearSelection();
  }

  addRotation(delta) {
    this.rotationTarget += delta;
  }

  // 导出当前画面（带背景、标题与祝福语）
  exportPNG(title = 'Merry Christmas', subtitle = '') {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const g = out.getContext('2d');
    const W = out.width;
    const H = out.height;

    const themeBg = (this.theme && this.theme.bg) || ['#1a1738', '#0d1026', '#05060f'];
    const bg = g.createRadialGradient(W * 0.52, H * 0.42, 0, W * 0.52, H * 0.42, Math.max(W, H) * 0.85);
    bg.addColorStop(0, themeBg[0]);
    bg.addColorStop(0.45, themeBg[1]);
    bg.addColorStop(1, themeBg[2]);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.drawImage(src, 0, 0);

    const scale = Math.min(W, H) / 1000;
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(232,213,255,0.4)';
    g.shadowBlur = 30 * scale;
    g.font = `italic ${Math.round(72 * scale)}px Georgia, "Times New Roman", serif`;
    g.fillText('Merry', W * 0.055, H * 0.28);
    g.fillText('Christmas', W * 0.055, H * 0.28 + 76 * scale);

    g.shadowBlur = 0;
    if (subtitle) {
      const maxW = W * 0.84;
      let fontSize = Math.round(26 * scale);
      g.font = `500 ${fontSize}px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif`;
      while (g.measureText(subtitle).width > maxW && fontSize > 12) {
        fontSize -= 2;
        g.font = `500 ${fontSize}px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif`;
      }
      g.fillStyle = '#ffe7bd';
      g.shadowColor = 'rgba(255, 205, 140, 0.45)';
      g.shadowBlur = 16 * scale;
      g.fillText(subtitle, W * 0.055, H * 0.28 + 76 * scale + Math.round(46 * scale));
      g.shadowBlur = 0;
    }
    return out.toDataURL('image/png');
  }
}
