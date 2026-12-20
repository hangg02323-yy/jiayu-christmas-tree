// 雪夜远山背景：参考 MyGame 的初雪场景，用 2D Canvas 画成有层次的黄昏雪景
// 由近到远：角落雪松 → 雪地灯笼 → 中景雪松 → 雪原 → 冰湖 → 雪山 → 极光晚霞
const TAU = Math.PI * 2;

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintSky(ctx, W, H, L, rng) {
  const horizonY = H * 0.62;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, L.skyTop);
  sky.addColorStop(0.42, L.skyMid);
  sky.addColorStop(0.76, L.skyLow);
  sky.addColorStop(1, L.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizonY + 2);

  // 星星
  const starCount = Math.round(190 * Math.max(1, W / H));
  for (let i = 0; i < starCount; i++) {
    const x = rng() * W;
    const y = Math.pow(rng(), 1.35) * horizonY * 0.64;
    const fade = 1 - y / (horizonY * 0.8);
    const r = 0.45 + rng() * (0.8 + 1.1 * fade);
    const a = 0.22 + rng() * 0.66 * (0.4 + 0.6 * fade);
    ctx.globalAlpha = a;
    ctx.fillStyle = L.star;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (r > 1.2) {
      ctx.globalAlpha = a * 0.32;
      ctx.fillRect(x - r * 4.2, y - 0.4, r * 8.4, 0.8);
      ctx.fillRect(x - 0.4, y - r * 4.2, 0.8, r * 8.4);
    }
  }
  ctx.globalAlpha = 1;

  // 极光天光帘
  for (let b = 0; b < 3; b++) {
    const baseY = horizonY * (0.36 + b * 0.07);
    const amp = H * (0.045 + b * 0.012);
    const freq = 2.4 + b * 1.1;
    const phase = b * 1.7 + rng() * 2;
    const col = L.aurora[b % L.aurora.length];
    for (let x = 0; x < W; x += 3) {
      const t = x / W;
      const y = baseY + Math.sin(t * freq * Math.PI + phase) * amp
        + Math.sin(t * 23 + b * 2) * amp * 0.22;
      const len = H * (0.16 + 0.05 * b) * (0.7 + 0.3 * Math.sin(t * 9 + phase));
      const g = ctx.createLinearGradient(0, y - len, 0, y + 12);
      g.addColorStop(0, col + '0)');
      g.addColorStop(0.72, col + '0.28)');
      g.addColorStop(0.9, col + '0.42)');
      g.addColorStop(1, col + '0)');
      ctx.globalAlpha = 0.10 + 0.07 * Math.sin(t * 17 + b * 3.1) + 0.03 * Math.sin(t * 61 + b);
      ctx.fillStyle = g;
      ctx.fillRect(x, y - len, 3, len + 12);
    }
  }
  ctx.globalAlpha = 1;

  // 地平线余晖（粉橙霞光）
  const glow = ctx.createRadialGradient(
    W * 0.5, horizonY, 0, W * 0.5, horizonY, Math.max(W * 0.54, H * 0.64)
  );
  glow.addColorStop(0, L.horizonGlow + 'd9');
  glow.addColorStop(0.32, L.horizonGlow + '66');
  glow.addColorStop(0.62, L.horizon + '30');
  glow.addColorStop(1, L.horizon + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, horizonY + H * 0.08);

  // 低空被晚霞染色的薄云
  for (let i = 0; i < 8; i++) {
    const cx = rng() * W;
    const cy = horizonY * (0.5 + rng() * 0.36);
    const rx = W * (0.11 + rng() * 0.17);
    const ry = H * (0.012 + rng() * 0.018);
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    cg.addColorStop(0, L.horizonGlow + '38');
    cg.addColorStop(0.55, L.horizon + '1c');
    cg.addColorStop(1, L.horizon + '00');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function makePeaks(W, baseH, count, minH, maxH, rng) {
  const peaks = [];
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5 + (rng() - 0.5) * 0.7) / count) * W;
    const h = minH + Math.pow(rng(), 0.85) * (maxH - minH);
    const w = h * (1.15 + rng() * 0.75);
    peaks.push({ x, h: Math.min(h, baseH), w, seed: rng() });
  }
  // 两端补峰，避免画面边缘断得太突然
  peaks.push({ x: -W * 0.02, h: minH * 0.9, w: minH * 1.4, seed: rng() });
  peaks.push({ x: W * 1.02, h: minH * 0.9, w: minH * 1.4, seed: rng() });
  return peaks;
}

function ridgeHeight(x, peaks) {
  let h = 0;
  for (let i = 0; i < peaks.length; i++) {
    const p = peaks[i];
    const d = Math.abs(x - p.x) / p.w;
    if (d < 1) {
      const v = p.h * Math.pow(1 - d, 1.22);
      if (v > h) h = v;
    }
  }
  return h;
}

function paintMountainRange(ctx, W, baseY, peaks, opt) {
  const step = Math.max(2, W / 460);
  const path = new Path2D();
  path.moveTo(0, baseY + 2);
  for (let x = 0; x <= W + step; x += step) {
    path.lineTo(Math.min(x, W), baseY - ridgeHeight(Math.min(x, W), peaks));
  }
  path.lineTo(W, baseY + 2);
  path.closePath();

  const g = ctx.createLinearGradient(0, baseY - opt.maxH, 0, baseY);
  g.addColorStop(0, opt.top);
  g.addColorStop(0.68, opt.mid);
  g.addColorStop(1, opt.base);
  ctx.fillStyle = g;
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  for (let i = 0; i < peaks.length; i++) {
    const p = peaks[i];
    if (p.h < opt.maxH * 0.22) continue;
    const topY = baseY - p.h;
    const sr = 0.42 + 0.2 * p.seed;
    const lx = p.x - p.w * sr;
    const rx = p.x + p.w * sr;
    const by = topY + p.h * sr;

    // 雪顶
    const snowPath = new Path2D();
    snowPath.moveTo(p.x, topY - 2);
    snowPath.lineTo(lx, by);
    const n = 7;
    for (let k = 1; k <= n; k++) {
      const fx = lx + ((rx - lx) * k) / n;
      const fy = by + (k % 2 ? p.h * 0.07 : -p.h * 0.03)
        + Math.sin(k * 1.9 + p.x * 0.013) * p.h * 0.03;
      snowPath.lineTo(fx, fy);
    }
    snowPath.closePath();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = opt.snow;
    ctx.fill(snowPath);

    // 左坡晚霞暖光
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = opt.glow;
    const lit = new Path2D();
    lit.moveTo(p.x, topY);
    lit.lineTo(lx, by - p.h * 0.06);
    lit.lineTo(p.x - p.w * 0.04, by - p.h * 0.3);
    lit.closePath();
    ctx.fill(lit);

    // 右坡冷影
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = opt.shade;
    const dark = new Path2D();
    dark.moveTo(p.x, topY);
    dark.lineTo(rx, by - p.h * 0.06);
    dark.lineTo(p.x + p.w * 0.05, by - p.h * 0.3);
    dark.closePath();
    ctx.fill(dark);
  }
  // 山脚雾气
  const mist = ctx.createLinearGradient(0, baseY - opt.maxH * 0.5, 0, baseY + 2);
  mist.addColorStop(0, opt.mist + '00');
  mist.addColorStop(1, opt.mist + '8c');
  ctx.globalAlpha = 1;
  ctx.fillStyle = mist;
  ctx.fillRect(0, baseY - opt.maxH, W, opt.maxH + 4);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function paintLake(ctx, W, topY, bottomY, L, rng) {
  const g = ctx.createLinearGradient(0, topY, 0, bottomY);
  g.addColorStop(0, L.lakeTop);
  g.addColorStop(0.34, L.lakeMid);
  g.addColorStop(1, L.lakeDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, topY, W, bottomY - topY);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, W, bottomY - topY);
  ctx.clip();

  // 晚霞在冰面上的倒影
  const refl = ctx.createRadialGradient(W * 0.5, topY, 0, W * 0.5, topY, Math.max(W * 0.4, (bottomY - topY) * 3));
  refl.addColorStop(0, L.horizonGlow + 'b8');
  refl.addColorStop(0.38, L.horizon + '55');
  refl.addColorStop(1, L.horizon + '00');
  ctx.fillStyle = refl;
  ctx.fillRect(0, topY, W, bottomY - topY);

  // 冰面反光横纹
  ctx.globalCompositeOperation = 'lighter';
  const lines = Math.round(42 * Math.max(1, W / 1280));
  for (let i = 0; i < lines; i++) {
    const y = topY + (bottomY - topY) * rng();
    const x = rng() * W;
    const len = W * (0.03 + rng() * 0.12);
    ctx.globalAlpha = 0.05 + rng() * 0.13;
    ctx.fillStyle = i % 3 ? L.mountainSnow : L.horizonGlow;
    ctx.fillRect(x - len / 2, y, len, 1 + rng() * 1.6);
  }
  ctx.globalCompositeOperation = 'source-over';

  // 冰裂纹
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = L.mountainSnow;
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    let x = rng() * W;
    let y = topY + (bottomY - topY) * (0.15 + rng() * 0.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rng() - 0.35) * W * 0.05;
      y += (rng() - 0.5) * (bottomY - topY) * 0.16;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function paintShorePines(ctx, W, shoreY, scaleH, L, rng) {
  // 湖对岸的远处小林带
  const n = Math.round(46 * Math.max(1, W / 1280));
  for (let i = 0; i < n; i++) {
    const x = rng() * W;
    const edge = Math.abs(x / W - 0.5) * 2;
    const h = scaleH * (0.008 + rng() * 0.014) * (0.8 + edge * 0.7);
    const w = h * (0.42 + rng() * 0.2);
    ctx.globalAlpha = 0.55 + edge * 0.3;
    ctx.fillStyle = L.pineFar;
    ctx.beginPath();
    ctx.moveTo(x, shoreY - h);
    ctx.lineTo(x + w, shoreY + 1);
    ctx.lineTo(x - w, shoreY + 1);
    ctx.closePath();
    ctx.fill();
    // 雪尖
    ctx.globalAlpha = 0.5 + edge * 0.3;
    ctx.fillStyle = L.pineSnow;
    ctx.beginPath();
    ctx.moveTo(x, shoreY - h);
    ctx.lineTo(x + w * 0.36, shoreY - h * 0.42);
    ctx.lineTo(x - w * 0.36, shoreY - h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintSnowfield(ctx, W, H, L, rng, topY) {
  const path = new Path2D();
  path.moveTo(0, H);
  path.lineTo(0, topY + H * 0.018);
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const x = (i / n) * W;
    const y = topY + Math.sin(i * 1.3 + 0.6) * H * 0.014 + (i % 2 ? H * 0.007 : -H * 0.004);
    path.lineTo(x, y);
  }
  path.lineTo(W, H);
  path.closePath();

  const g = ctx.createLinearGradient(0, topY - H * 0.01, 0, H);
  g.addColorStop(0, L.groundTop);
  g.addColorStop(0.34, L.groundMid);
  g.addColorStop(0.76, L.groundLow);
  g.addColorStop(1, L.groundDeep);
  ctx.fillStyle = g;
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  // 雪丘阴影
  for (let i = 0; i < 11; i++) {
    const cx = rng() * W;
    const cy = topY + (H - topY) * (0.1 + rng() * 0.82);
    const rx = W * (0.08 + rng() * 0.2);
    const ry = H * (0.012 + rng() * 0.036);
    const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    sg.addColorStop(0, L.shade + '66');
    sg.addColorStop(1, L.shade + '00');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // 雪面亮部
  for (let i = 0; i < 9; i++) {
    const cx = rng() * W;
    const cy = topY + (H - topY) * (0.08 + rng() * 0.6);
    const rx = W * (0.1 + rng() * 0.22);
    const ry = H * (0.01 + rng() * 0.026);
    const lg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    lg.addColorStop(0, L.pineSnow + '40');
    lg.addColorStop(1, L.pineSnow + '00');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // 雪粒闪光
  const flecks = Math.round(90 * Math.max(1, W / 1280));
  for (let i = 0; i < flecks; i++) {
    const x = rng() * W;
    const y = topY + rng() * (H - topY);
    ctx.globalAlpha = 0.2 + rng() * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 0.6 + rng() * 1.1, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function paintSnowMound(ctx, cx, cy, rx, ry, L) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, TAU);
  ctx.quadraticCurveTo(cx + rx * 0.5, cy + ry * 0.55, cx, cy + ry * 0.42);
  ctx.quadraticCurveTo(cx - rx * 0.5, cy + ry * 0.55, cx - rx, cy);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry * 0.55);
  g.addColorStop(0, L.pineSnow);
  g.addColorStop(0.55, L.groundTop);
  g.addColorStop(1, L.groundMid);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = L.pineSnow;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1, ry * 0.07);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.96, ry * 0.94, 0, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

// 层叠雪松：每层树枝是一个带尖角的下垂扇形，上面盖一层雪
function paintPine(ctx, x, baseY, height, width, L, opt = {}) {
  const dark = opt.dark || L.pineNear;
  const snow = opt.snow || L.pineSnow;
  const snowShade = opt.snowShade || L.pineSnowShade;
  const snowAmt = opt.snowAmt ?? 1;
  const tiers = opt.tiers || Math.max(5, Math.round(height / (width * 0.42)));
  const trunkW = width * 0.085;
  const trunkH = height * 0.1;

  ctx.fillStyle = L.pineMid;
  ctx.fillRect(x - trunkW / 2, baseY - trunkH, trunkW, trunkH + 2);

  const crownH = height - trunkH * 0.4;
  const topY = baseY - height;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const tierTop = topY + crownH * t * 0.86;
    const tierW = (width / 2) * Math.pow((i + 1.25) / tiers, 1.02) * 1.08;
    const th = (crownH / tiers) * 2.45;

    // 深色树冠
    const g = ctx.createLinearGradient(x - tierW, tierTop, x + tierW, tierTop + th);
    g.addColorStop(0, dark);
    g.addColorStop(0.55, dark);
    g.addColorStop(1, opt.lit || L.pineMid);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, tierTop);
    ctx.quadraticCurveTo(x + tierW * 0.36, tierTop + th * 0.42, x + tierW, tierTop + th * 0.84);
    const lobes = 4;
    for (let k = 1; k <= lobes; k++) {
      const fx = x + tierW - (tierW * 2 * k) / lobes;
      const midX = x + tierW - (tierW * 2 * (k - 0.5)) / lobes;
      const tipY = tierTop + th * (0.84 + (k % 2 ? 0.14 : 0.03));
      ctx.quadraticCurveTo(midX, tierTop + th * 0.62, fx, tipY);
    }
    ctx.quadraticCurveTo(x - tierW * 0.36, tierTop + th * 0.42, x, tierTop);
    ctx.closePath();
    ctx.fill();

    // 层间积雪
    if (snowAmt > 0) {
      const sw = tierW * 0.9;
      const sTop = tierTop + th * 0.03;
      ctx.fillStyle = snow;
      ctx.globalAlpha = (0.8 + 0.2 * (1 - t)) * snowAmt;
      ctx.beginPath();
      ctx.moveTo(x, sTop);
      ctx.quadraticCurveTo(x + sw * 0.34, sTop + th * 0.34, x + sw, sTop + th * 0.66);
      for (let k = 1; k <= 4; k++) {
        const fx = x + sw - (sw * 2 * k) / 4;
        const midX = x + sw - (sw * 2 * (k - 0.5)) / 4;
        const dip = th * (k % 2 ? 0.52 : 0.34);
        ctx.quadraticCurveTo(midX, sTop + dip + th * 0.14, fx, sTop + th * 0.66);
      }
      ctx.quadraticCurveTo(x - sw * 0.34, sTop + th * 0.34, x, sTop);
      ctx.closePath();
      ctx.fill();

      // 雪面背光冷影
      ctx.fillStyle = snowShade;
      ctx.globalAlpha = 0.34 * snowAmt;
      ctx.beginPath();
      ctx.moveTo(x + sw * 0.04, sTop + th * 0.17);
      ctx.quadraticCurveTo(x + sw * 0.5, sTop + th * 0.48, x + sw * 0.9, sTop + th * 0.68);
      ctx.quadraticCurveTo(x + sw * 0.55, sTop + th * 0.68, x + sw * 0.2, sTop + th * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // 远处雾化
  if (opt.mist > 0) {
    ctx.save();
    ctx.globalAlpha = opt.mist;
    const mg = ctx.createLinearGradient(0, topY, 0, baseY);
    mg.addColorStop(0, L.horizon + '00');
    mg.addColorStop(1, L.horizon + 'b0');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + width * 0.56, baseY);
    ctx.lineTo(x - width * 0.56, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function paintLantern(ctx, x, baseY, h, L) {
  // 暖光晕
  const ly = baseY - h * 0.78;
  const halo = ctx.createRadialGradient(x, ly, 0, x, ly, h * 2.3);
  halo.addColorStop(0, L.lantern + '8c');
  halo.addColorStop(0.35, L.lantern + '38');
  halo.addColorStop(1, L.lantern + '00');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, ly, h * 2.3, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 灯杆
  ctx.fillStyle = L.pineNear;
  ctx.fillRect(x - h * 0.035, ly, h * 0.07, baseY - ly);
  // 灯罩
  const lw = h * 0.24;
  const lh = h * 0.32;
  ctx.fillStyle = L.lantern;
  ctx.beginPath();
  ctx.roundRect(x - lw / 2, ly - lh / 2, lw, lh, lw * 0.22);
  ctx.fill();
  ctx.fillStyle = L.lanternCore;
  ctx.beginPath();
  ctx.roundRect(x - lw * 0.28, ly - lh * 0.34, lw * 0.56, lh * 0.56, lw * 0.16);
  ctx.fill();
  // 灯顶积雪
  ctx.fillStyle = L.pineSnow;
  ctx.beginPath();
  ctx.ellipse(x, ly - lh / 2 - h * 0.02, lw * 0.56, h * 0.045, 0, 0, TAU);
  ctx.fill();
  // 灯下雪地暖光
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = L.lantern;
  ctx.beginPath();
  ctx.ellipse(x, baseY + h * 0.02, h * 0.55, h * 0.09, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function makeWinterSky(theme, aspect = 1.33, lowPower = false) {
  const L = theme.land;
  const H = lowPower ? 820 : 1160;
  const a = Math.min(2.6, Math.max(0.5, aspect || 1.33));
  const W = Math.round(H * a);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(0x1225 + Math.round(a * 100));

  const horizonY = H * 0.62;
  const lakeTop = H * 0.638;
  const lakeBottom = H * 0.72;
  const groundTop = H * 0.702;
  // 树尺寸基准：竖屏时按宽度收缩，避免两侧树把画面挡满
  const treeBase = Math.min(H, W * 1.12);

  // 1. 天空、星星、极光、晚霞
  paintSky(ctx, W, H, L, rng);

  // 2. 远山（淡紫蓝 + 粉雪）
  const farMax = H * 0.2;
  const farPeaks = makePeaks(W, farMax, Math.max(6, Math.round(a * 7)), farMax * 0.45, farMax, rng);
  paintMountainRange(ctx, W, horizonY, farPeaks, {
    maxH: farMax,
    top: L.mountainFar,
    mid: L.mountainFarBase,
    base: L.mountainHaze,
    snow: L.mountainSnow,
    glow: L.mountainGlow,
    shade: L.mountainFar,
    mist: L.mist,
  });

  // 3. 近山（更深、更清晰）
  const nearMax = H * 0.105;
  const nearPeaks = makePeaks(W, nearMax, Math.max(7, Math.round(a * 8)), nearMax * 0.4, nearMax, rng);
  paintMountainRange(ctx, W, horizonY + H * 0.008, nearPeaks, {
    maxH: nearMax,
    top: L.mountainNear,
    mid: L.mountainNearBase,
    base: L.mountainNearBase,
    snow: L.mountainNearSnow,
    glow: L.mountainGlow,
    shade: L.mountainNear,
    mist: L.mist,
  });

  // 4. 湖对岸的雪松林带
  paintShorePines(ctx, W, lakeTop + H * 0.004, treeBase, L, rng);

  // 5. 冰湖倒影
  paintLake(ctx, W, lakeTop, lakeBottom, L, rng);

  // 6. 雪原
  paintSnowfield(ctx, W, H, L, rng, groundTop);

  // 7. 中景雪松（湖岸两侧，带雾）
  const midPines = [
    [0.03, 0.732, 0.17, 0.09], [0.085, 0.738, 0.2, 0.1], [0.15, 0.74, 0.16, 0.085],
    [0.215, 0.744, 0.2, 0.1], [0.27, 0.738, 0.14, 0.075],
    [0.97, 0.732, 0.17, 0.09], [0.915, 0.74, 0.21, 0.105], [0.85, 0.742, 0.16, 0.085],
    [0.785, 0.744, 0.19, 0.095], [0.73, 0.738, 0.14, 0.075],
  ];
  for (const [fx, fy, fh, fw] of midPines) {
    paintPine(ctx, fx * W, fy * H, fh * treeBase, fw * treeBase, L, {
      dark: L.pineFar,
      snow: L.pineSnow,
      snowShade: L.pineSnowShade,
      mist: 0.34,
      snowAmt: 0.95,
      tiers: 6,
    });
  }

  // 8. 中景雪堆
  paintSnowMound(ctx, W * 0.16, H * 0.83, treeBase * 0.1, treeBase * 0.028, L);
  paintSnowMound(ctx, W * 0.86, H * 0.84, treeBase * 0.11, treeBase * 0.03, L);
  paintSnowMound(ctx, W * 0.36, H * 0.775, treeBase * 0.07, treeBase * 0.018, L);
  paintSnowMound(ctx, W * 0.66, H * 0.78, treeBase * 0.075, treeBase * 0.02, L);

  // 9. 灯笼（雪地两侧）
  paintLantern(ctx, W * 0.285, H * 0.842, treeBase * 0.062, L);
  paintLantern(ctx, W * 0.345, H * 0.806, treeBase * 0.045, L);
  paintLantern(ctx, W * 0.715, H * 0.842, treeBase * 0.062, L);
  paintLantern(ctx, W * 0.655, H * 0.806, treeBase * 0.045, L);

  // 10. 近景雪松（更大、更暗，压在画面两侧）
  const nearPines = [
    [0.015, 0.9, 0.34, 0.18], [0.105, 0.894, 0.31, 0.165], [0.195, 0.9, 0.25, 0.135],
    [0.985, 0.9, 0.35, 0.185], [0.895, 0.894, 0.32, 0.17], [0.805, 0.9, 0.25, 0.135],
  ];
  for (const [fx, fy, fh, fw] of nearPines) {
    paintPine(ctx, fx * W, fy * H, fh * treeBase, fw * treeBase, L, {
      dark: L.pineMid,
      lit: L.pineFar,
      snow: L.pineSnow,
      snowShade: L.pineSnowShade,
      mist: 0.1,
      snowAmt: 1,
      tiers: 7,
    });
  }

  // 11. 前景角落大松树（带雪，最新的一层）
  const frontPines = [
    [-0.015, 1.02, 0.56, 0.3], [0.115, 1.03, 0.46, 0.24],
    [1.015, 1.02, 0.57, 0.3], [0.885, 1.03, 0.45, 0.235],
  ];
  for (const [fx, fy, fh, fw] of frontPines) {
    paintPine(ctx, fx * W, fy * H, fh * treeBase, fw * treeBase, L, {
      dark: L.pineNear,
      lit: L.pineMid,
      snow: L.pineSnow,
      snowShade: L.pineSnowShade,
      snowAmt: 1,
      tiers: 8,
    });
  }

  // 12. 最前景雪堆（压住树根）
  paintSnowMound(ctx, W * 0.06, H * 0.99, treeBase * 0.24, treeBase * 0.07, L);
  paintSnowMound(ctx, W * 0.94, H * 0.99, treeBase * 0.25, treeBase * 0.072, L);
  paintSnowMound(ctx, W * 0.3, H * 1.0, treeBase * 0.18, treeBase * 0.045, L);
  paintSnowMound(ctx, W * 0.7, H * 1.0, treeBase * 0.18, treeBase * 0.045, L);

  // 底部柔和压暗，保证工具栏 / 文字可读
  const bottom = ctx.createLinearGradient(0, H * 0.82, 0, H);
  bottom.addColorStop(0, L.groundDeep + '00');
  bottom.addColorStop(1, '#04050fcc');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H * 0.82, W, H * 0.18);

  return canvas;
}
