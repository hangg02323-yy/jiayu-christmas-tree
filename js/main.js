// 页面交互主逻辑：照片、手势、触摸、音乐、保存画面
import { TreeScene, THEMES } from './tree-scene.js?v=6';

const $ = (sel) => document.querySelector(sel);

const canvas = $('#scene');
const video = $('#camera');
const overlay = $('#cameraOverlay');
const cameraBox = $('#cameraBox');
const statusEl = $('#status');
const statusText = $('#statusText');
const guideGather = $('#guideGather');
const guideScatter = $('#guideScatter');
const guideWall = $('#guideWall');
const btnGesture = $('#btnGesture');
const btnUpload = $('#btnUpload');
const btnAuto = $('#btnAuto');
const btnMusic = $('#btnMusic');
const btnTheme = $('#btnTheme');
const btnSave = $('#btnSave');
const btnHide = $('#btnHide');
const btnResetPhotos = $('#btnResetPhotos');
const fileInput = $('#fileInput');
const shotModal = $('#shotModal');
const shotImage = $('#shotImage');
const shotDownload = $('#shotDownload');
const hintToast = $('#hintToast');
const cameraTag = $('#cameraTag');

const lowPower = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const scene = new TreeScene(canvas, { lowPower });
const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
let hand = null; // MediaPipe 相关模块等到点「开启手势」时再按需加载
let uiHidden = false;
let hintTimer = 0;

/* ------------------------------------------------------------------ */
/* 隐藏 / 显示界面控件                                                 */
/* ------------------------------------------------------------------ */
function setUiHidden(hidden) {
  uiHidden = !!hidden;
  document.body.classList.toggle('ui-hidden', uiHidden);
  clearTimeout(hintTimer);
  if (uiHidden) {
    hintToast.classList.add('show');
    hintTimer = setTimeout(() => hintToast.classList.remove('show'), 2600);
  } else {
    hintToast.classList.remove('show');
  }
}

btnHide.addEventListener('click', () => setUiHidden(true));

/* ------------------------------------------------------------------ */
/* 状态提示                                                            */
/* ------------------------------------------------------------------ */
let statusLockUntil = 0;

function setStatus(text, { error = false, lock = 0 } = {}) {
  statusText.textContent = text;
  statusEl.classList.toggle('error', !!error);
  if (lock) statusLockUntil = performance.now() + lock;
}

/* ------------------------------------------------------------------ */
/* 倒计时到 12.25                                                      */
/* ------------------------------------------------------------------ */
let countdownLabel = '';

function updateCountdown() {
  const now = new Date();
  const year = now.getFullYear();
  const start = new Date(year, 11, 25, 0, 0, 0);
  const end = new Date(year, 11, 26, 0, 0, 0);
  let target = start;
  if (now >= end) target = new Date(year + 1, 11, 25, 0, 0, 0);
  const days = Math.max(0, Math.ceil((target - now) / 86400000));
  const cdPrefix = $('#cdPrefix');
  const cdDays = $('#cdDays');
  const cdSuffix = $('#cdSuffix');
  if (days === 0) {
    cdPrefix.textContent = '今天就是';
    cdDays.textContent = '12.25';
    cdSuffix.textContent = '· 圣诞快乐';
    countdownLabel = '12.25 · 圣诞快乐';
  } else {
    cdPrefix.textContent = '距离 12.25 还有';
    cdDays.textContent = String(days);
    cdSuffix.textContent = '天';
    countdownLabel = `12.25 还有 ${days} 天`;
  }
}

/* ------------------------------------------------------------------ */
/* 默认占位照片（可被上传的照片替换）                                   */
/* ------------------------------------------------------------------ */
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePlaceholder(index) {
  const S = 480;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rnd = mulberry32(index * 7919 + 13);
  const skies = [
    ['#16324f', '#0b132b', '#f6c37a'],
    ['#2b2357', '#120f2e', '#ffd9a0'],
    ['#1a3d46', '#0a1a22', '#fff1c9'],
    ['#3b2748', '#160f26', '#ffcf93'],
    ['#213a5a', '#0b1226', '#e8c9a0'],
    ['#123c3a', '#081b1e', '#f3d79c'],
  ];
  const [c1, c2, accent] = skies[index % skies.length];

  const bg = g.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, c1);
  bg.addColorStop(1, c2);
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);

  // 星星
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.25 + rnd() * 0.7;
    g.fillStyle = rnd() > 0.8 ? accent : '#fff8ea';
    g.beginPath();
    g.arc(rnd() * S, rnd() * S * 0.66, rnd() * 1.8 + 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // 雪地
  const hill = g.createLinearGradient(0, S * 0.72, 0, S);
  hill.addColorStop(0, 'rgba(230,238,255,0.16)');
  hill.addColorStop(1, 'rgba(230,238,255,0.05)');
  g.fillStyle = hill;
  g.beginPath();
  g.moveTo(0, S * 0.8);
  g.quadraticCurveTo(S * 0.3, S * 0.7, S * 0.58, S * 0.8);
  g.quadraticCurveTo(S * 0.82, S * 0.88, S, S * 0.78);
  g.lineTo(S, S);
  g.lineTo(0, S);
  g.closePath();
  g.fill();

  const motif = index % 6;
  g.save();
  g.translate(S / 2, S * 0.52);

  if (motif === 0 || motif === 5) {
    // 圣诞树
    g.shadowColor = accent;
    g.shadowBlur = 26;
    g.fillStyle = accent;
    g.beginPath();
    g.arc(0, -118, 8, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    const layers = 4;
    for (let k = 0; k < layers; k++) {
      const w = 44 + k * 25;
      const yTop = -100 + k * 44;
      g.fillStyle = k % 2 ? '#1f8a63' : '#176f52';
      g.beginPath();
      g.moveTo(0, yTop - 48);
      g.lineTo(w, yTop + 36);
      g.lineTo(-w, yTop + 36);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#3a2a1c';
    g.fillRect(-9, 76, 18, 30);
    // 彩灯
    const lights = ['#ffd98c', '#ff9d7a', '#b9f2ff', '#fff6d8'];
    for (let k = 0; k < 16; k++) {
      const t = k / 16;
      const y = -70 + t * 140;
      const spread = 22 + t * 78;
      g.fillStyle = lights[k % lights.length];
      g.beginPath();
      g.arc((rnd() - 0.5) * 2 * spread, y, 3.4, 0, Math.PI * 2);
      g.fill();
    }
  } else if (motif === 1) {
    // 月亮 + 小屋
    g.fillStyle = '#ffe8b0';
    g.shadowColor = '#ffdf9c';
    g.shadowBlur = 30;
    g.beginPath();
    g.arc(-52, -92, 34, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#241a2f';
    g.beginPath();
    g.moveTo(-22, 60);
    g.lineTo(-22, 4);
    g.lineTo(22, -24);
    g.lineTo(66, 4);
    g.lineTo(66, 60);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffcf7a';
    g.fillRect(0, 16, 16, 18);
    g.fillRect(36, 16, 16, 18);
    g.fillStyle = '#e8eefc';
    g.fillRect(28, 40, 14, 20);
  } else if (motif === 2) {
    // 雪人
    g.fillStyle = '#f2f6ff';
    g.beginPath();
    g.arc(0, 44, 46, 0, Math.PI * 2);
    g.arc(0, -16, 32, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff1d6';
    g.beginPath();
    g.arc(0, -76, 24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff9d5c';
    g.beginPath();
    g.moveTo(0, -76);
    g.lineTo(26, -68);
    g.lineTo(0, -64);
    g.closePath();
    g.fill();
    g.fillStyle = '#20233a';
    g.beginPath();
    g.arc(-8, -82, 3, 0, Math.PI * 2);
    g.arc(8, -82, 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d94f4f';
    g.fillRect(-24, -52, 48, 9);
    g.fillStyle = accent;
    g.beginPath();
    g.arc(0, 12, 4, 0, Math.PI * 2);
    g.arc(0, 34, 4, 0, Math.PI * 2);
    g.fill();
  } else if (motif === 3) {
    // 礼物盒
    const boxes = [
      [-70, 20, 64, 58, '#b8474c', '#ffd98c'],
      [6, 30, 56, 48, '#2f6b7a', '#ffe6b0'],
      [-30, -30, 52, 50, '#6b4a8c', '#ffd0a0'],
    ];
    for (const [x, y, w, h, col, ribbon] of boxes) {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x, y, w, 5);
      g.fillStyle = ribbon;
      g.fillRect(x + w / 2 - 5, y, 10, h);
      g.fillRect(x, y + h / 2 - 4, w, 8);
      g.beginPath();
      g.arc(x + w / 2, y, 10, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#f8e6c8';
    for (let k = 0; k < 18; k++) {
      g.globalAlpha = 0.5 + rnd() * 0.5;
      g.beginPath();
      g.arc((rnd() - 0.5) * 300, -40 + rnd() * 160, 1.6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  } else if (motif === 4) {
    // 爱心与光
    g.shadowColor = accent;
    g.shadowBlur = 42;
    g.fillStyle = '#ffd2c2';
    g.beginPath();
    g.moveTo(0, 68);
    g.bezierCurveTo(-112, -6, -60, -104, 0, -42);
    g.bezierCurveTo(60, -104, 112, -6, 0, 68);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, -20, 96, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // 飘雪
  for (let i = 0; i < 60; i++) {
    g.globalAlpha = 0.25 + rnd() * 0.65;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, rnd() * 2.6 + 0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  return c.toDataURL('image/jpeg', 0.8);
}

/* ------------------------------------------------------------------ */
/* 照片加载 / 上传                                                     */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = 'ct3d.photos.v1';
const MAX_PHOTOS = 10;
const CAPTIONS = [
  'Winter lights',
  'Warm wishes',
  'Snowy night',
  'Little joys',
  'December',
  'Our memory',
  'Stars & you',
  'Home for Christmas',
  'Snowfall',
  'The best gift',
];

let photoUrls = [];
let usingDefaultPhotos = true;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

function captionsFor(urls) {
  return urls.map((_, i) => CAPTIONS[i % CAPTIONS.length]);
}

function loadSavedPhotos() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(arr) && arr.length) return arr.filter((x) => typeof x === 'string').slice(0, MAX_PHOTOS);
  } catch (err) {
    /* ignore */
  }
  return null;
}

function savePhotos(urls) {
  if (usingDefaultPhotos) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(urls));
  } catch (err) {
    // 隐私模式或超出配额时忽略：照片仍保留在内存里
  }
}

async function refreshPhotos() {
  await scene.loadPhotos(photoUrls, captionsFor(photoUrls));
}

async function initPhotos() {
  const saved = loadSavedPhotos();
  if (saved && saved.length) {
    photoUrls = saved;
    usingDefaultPhotos = false;
  } else {
    photoUrls = Array.from({ length: 6 }, (_, i) => makePlaceholder(i));
    usingDefaultPhotos = true;
  }
  await refreshPhotos();
}

async function fileToPhotoDataURL(file) {
  const dataURL = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(new Error('读取照片失败'));
    fr.readAsDataURL(file);
  });
  const img = await loadImage(dataURL);
  const max = 420;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#f5f0e6';
  g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.78);
}

btnUpload.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async () => {
  const files = Array.from(fileInput.files || []).filter((f) => f.type.startsWith('image/'));
  fileInput.value = '';
  if (!files.length) return;
  setStatus('正在处理照片…', { lock: 2500 });
  const urls = [];
  for (const file of files.slice(0, MAX_PHOTOS)) {
    try {
      urls.push(await fileToPhotoDataURL(file));
    } catch (err) {
      console.warn('skip photo', err);
    }
  }
  if (!urls.length) {
    setStatus('没有读取到有效的照片', { error: true, lock: 3000 });
    return;
  }
  if (usingDefaultPhotos) {
    photoUrls = urls;
    usingDefaultPhotos = false;
  } else {
    photoUrls = [...photoUrls, ...urls].slice(-MAX_PHOTOS);
  }
  savePhotos(photoUrls);
  await refreshPhotos();
  setStatus(`已挂上 ${urls.length} 张照片 · 点击或捏合放大`, { lock: 3000 });
});

btnResetPhotos.addEventListener('click', async () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    /* ignore */
  }
  usingDefaultPhotos = true;
  photoUrls = Array.from({ length: 6 }, (_, i) => makePlaceholder(i));
  await refreshPhotos();
  setStatus('已恢复默认照片', { lock: 2500 });
});

/* ------------------------------------------------------------------ */
/* 聚成一棵树 / 散成星河                                                */
/* ------------------------------------------------------------------ */
let activeMorph = -1;
let activeWall = null;

function updateMorphUI() {
  const target = scene.targetProgress;
  if (target !== activeMorph) {
    activeMorph = target;
    guideGather.classList.toggle('active', target === 0);
    guideScatter.classList.toggle('active', target === 1);
  }
  if (scene.wallMode !== activeWall) {
    activeWall = scene.wallMode;
    guideWall.classList.toggle('active', activeWall);
  }
}

for (const btn of [guideGather, guideScatter]) {
  btn.addEventListener('click', () => {
    if (scene.wallMode) scene.setPhotoWall(false);
    scene.setMorph(Number(btn.dataset.morph));
  });
}

guideWall.addEventListener('click', () => {
  scene.setPhotoWall(!scene.wallMode);
  setStatus(scene.wallMode ? '✌️ 照片墙已打开 · 再点一次收起' : '照片墙已收起', { lock: 1800 });
});

/* ------------------------------------------------------------------ */
/* 拖动旋转 / 点击照片                                                  */
/* ------------------------------------------------------------------ */
let drag = null;

canvas.addEventListener('pointerdown', (e) => {
  if (drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: 0 };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {
    /* ignore */
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.lastX;
  drag.lastX = e.clientX;
  drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y);
  drag.y = e.clientY;
  if (Math.abs(dx) > 0) scene.addRotation(dx * 0.0052);
});

function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (d.moved < 9) {
    if (uiHidden) {
      // 界面隐藏时，轻点屏幕先恢复所有按钮，不误触照片
      setUiHidden(false);
      return;
    }
    const idx = scene.pickAt(e.clientX, e.clientY, lowPower ? 58 : 66);
    if (idx >= 0) {
      const cur = scene.photos.indexOf(scene.selected);
      if (cur === idx) scene.clearSelection();
      else scene.selectIndex(idx);
    } else if (scene.selected) {
      scene.clearSelection();
    }
  }
}

canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', (e) => {
  if (drag && e.pointerId === drag.id) drag = null;
});

/* ------------------------------------------------------------------ */
/* 手势                                                                */
/* ------------------------------------------------------------------ */
let gestureOn = false;
let prevGesture = 'none';
let lastGestureUi = 0;
let peaceArmed = true;   // 比耶手势需要稳定保持一小段时间才触发，避免抖动
let peaceHoldTime = 0;
let peaceGapTime = 0;

function gestureErrorMessage(err) {
  const name = err && err.name;
  if (isWeChat) {
    return '微信内置浏览器可能无法使用摄像头 · 点右上角 ··· 选择「在浏览器中打开」；触摸操作仍可用';
  }
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return '摄像头权限被拒绝 · 请在浏览器地址栏或设置里允许摄像头后重试';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '没有找到摄像头 · 可以用手指拖动和点击照片继续玩';
  }
  if (name === 'NotReadableError') {
    return '摄像头被其他应用占用 · 关掉占用它的应用后重试';
  }
  if (!window.isSecureContext) {
    return '当前页面不是 HTTPS，浏览器不允许调用摄像头 · 请用 https 链接打开';
  }
  return `手势启动失败：${(err && err.message) || '未知错误'} · 触摸操作仍可用`;
}

async function enableGesture() {
  btnGesture.disabled = true;
  btnGesture.textContent = '⏳ 正在准备…';
  cameraBox.hidden = false;
  try {
    if (!hand) {
      const { HandController } = await import('./gestures.js?v=6');
      hand = new HandController({ video, overlay });
      if (new URLSearchParams(location.search).has('debug')) window.__ctHand = hand;
    }
    await hand.start();
    gestureOn = true;
    prevGesture = 'none';
    peaceArmed = true;
    peaceHoldTime = 0;
    peaceGapTime = 0;
    btnGesture.textContent = '✋ 手势已开启';
    btnGesture.classList.add('on');
    setStatus('把手放进取景框 · 握拳聚树 / 张掌散开 / 捏合照 / 移动手掌转动', { lock: 2200 });
  } catch (err) {
    console.error(err);
    if (hand) hand.stop();
    cameraBox.hidden = true;
    btnGesture.textContent = '✋ 开启手势';
    btnGesture.classList.remove('on');
    setStatus(gestureErrorMessage(err), { error: true, lock: 6000 });
  } finally {
    btnGesture.disabled = false;
  }
}

function disableGesture() {
  if (hand) hand.stop();
  gestureOn = false;
  prevGesture = 'none';
  peaceArmed = true;
  peaceHoldTime = 0;
  peaceGapTime = 0;
  cameraBox.hidden = true;
  btnGesture.textContent = '✋ 开启手势';
  btnGesture.classList.remove('on');
  scene.clearSelection();
  setStatus('手势已关闭 · 拖动画面转动，点击照片查看');
}

btnGesture.addEventListener('click', () => {
  if (gestureOn) disableGesture();
  else enableGesture();
});

function applyGesture(now, dt) {
  if (!hand) return;
  hand.update(now);
  const state = hand.state;

  // 掌心横向移动 → 旋转（原始画面 x 与镜像预览相反，取负号）
  if (hand.present && state !== 'pinch' && state !== 'peace' && hand.prevPalmX !== null) {
    const delta = -hand.deltaX;
    if (Math.abs(delta) < 0.18) scene.addRotation(delta * 4.8);
  }

  // 捏合边缘触发：捏住拿起下一张，松开收回
  if (state === 'pinch' && prevGesture !== 'pinch') scene.pickNext();
  else if (state !== 'pinch' && prevGesture === 'pinch') scene.clearSelection();

  // 比耶：连续保持约 0.3 秒才切换一次照片墙，避免识别抖动导致刚打开又关上
  if (state === 'peace') {
    peaceGapTime = 0;
    if (peaceArmed) peaceHoldTime += dt;
  } else {
    peaceGapTime += dt;
    if (peaceGapTime > 0.12) peaceHoldTime = 0;
    if (!peaceArmed && peaceGapTime >= 0.35) peaceArmed = true;
  }
  if (peaceArmed && peaceHoldTime >= 0.3) {
    peaceArmed = false;
    peaceHoldTime = 0;
    scene.setPhotoWall(!scene.wallMode);
    setStatus(
      scene.wallMode ? '✌️ 比耶 · 照片墙已打开（再比一次收起）' : '✌️ 比耶 · 照片墙已收起',
      { lock: 1600 }
    );
  }

  if (state === 'fist') {
    if (scene.wallMode) scene.setPhotoWall(false);
    scene.setMorph(0);
  } else if (state === 'open') {
    if (scene.wallMode) scene.setPhotoWall(false);
    scene.setMorph(1);
  }
  prevGesture = state;

  if (now - lastGestureUi > 140) {
    lastGestureUi = now;
    const gestureBadge = { fist: '✊ 握拳', open: '🖐 张开', pinch: '🤏 捏合', peace: '✌️ 比耶' };
    if (cameraTag) {
      cameraTag.textContent = hand.present ? gestureBadge[state] || '✋ 识别中' : '把手放进取景框';
    }
    if (now < statusLockUntil) return;
    if (!hand.present) {
      setStatus('把手放进取景框里，手心对着摄像头');
    } else if (state === 'pinch') {
      setStatus('🤏 已拿起照片 · 松开手指放回树上');
    } else if (state === 'fist') {
      setStatus('✊ 握拳 · 聚成一棵树');
    } else if (state === 'open') {
      setStatus('🖐 张开手掌 · 散成星河');
    } else if (state === 'peace') {
      setStatus(scene.wallMode ? '✌️ 照片墙已打开 · 再比一次收起' : '✌️ 比耶 · 照片墙');
    } else {
      setStatus('✋ 移动手掌转动 · 握拳聚树 / 张掌散开 / 捏合照');
    }
  }
}

/* ------------------------------------------------------------------ */
/* 自动转动 / 音乐 / 保存                                               */
/* ------------------------------------------------------------------ */
btnAuto.addEventListener('click', () => {
  scene.autoRotate = !scene.autoRotate;
  btnAuto.classList.toggle('on', scene.autoRotate);
  btnAuto.textContent = scene.autoRotate ? '↻ 自动转动' : '↻ 已暂停转动';
});

/* ------------------------------------------------------------------ */
/* 主题切换                                                            */
/* ------------------------------------------------------------------ */
const THEME_ORDER = ['emerald', 'rose', 'ice'];
const THEME_KEY = 'ct3d.theme.v1';

function applyTheme(key, { save = true } = {}) {
  if (!THEMES[key]) key = 'emerald';
  scene.setTheme(key);
  for (const k of THEME_ORDER) document.body.classList.remove(THEMES[k].bodyClass);
  document.body.classList.add(THEMES[key].bodyClass);
  document.documentElement.style.setProperty('--gold', THEMES[key].css.gold);
  document.documentElement.style.setProperty('--gold-strong', THEMES[key].css.goldStrong);
  btnTheme.textContent = `🎨 ${THEMES[key].name}`;
  if (save) {
    try {
      localStorage.setItem(THEME_KEY, key);
    } catch (err) {
      /* ignore */
    }
  }
  return key;
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || 'emerald';
  } catch (err) {
    return 'emerald';
  }
}

btnTheme.addEventListener('click', () => {
  const cur = scene.themeKey;
  const next = THEME_ORDER[(THEME_ORDER.indexOf(cur) + 1) % THEME_ORDER.length];
  applyTheme(next);
  setStatus(`已切换主题：${THEMES[next].name}`, { lock: 1600 });
});

const MusicBox = (() => {
  let ctx = null;
  let timer = 0;
  let playing = false;
  let nextTime = 0;
  let idx = 0;
  const N = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0,
    A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33,
  };
  // Jingle Bells 主旋律（音名, 拍数）
  const seq = [
    ['E4', 0.5], ['E4', 0.5], ['E4', 1],
    ['E4', 0.5], ['E4', 0.5], ['E4', 1],
    ['E4', 0.5], ['G4', 0.5], ['C4', 0.75], ['D4', 0.25], ['E4', 2],
    ['F4', 0.5], ['F4', 0.5], ['F4', 0.75], ['F4', 0.25],
    ['F4', 0.5], ['E4', 0.5], ['E4', 0.5], ['E4', 0.25], ['E4', 0.25],
    ['E4', 0.5], ['D4', 0.5], ['D4', 0.5], ['E4', 0.5], ['D4', 1], ['G4', 1],
    ['E4', 0.5], ['E4', 0.5], ['E4', 1],
    ['E4', 0.5], ['E4', 0.5], ['E4', 1],
    ['E4', 0.5], ['G4', 0.5], ['C4', 0.75], ['D4', 0.25], ['E4', 2],
    ['F4', 0.5], ['F4', 0.5], ['F4', 0.75], ['F4', 0.25],
    ['G4', 0.5], ['G4', 0.5], ['F4', 0.5], ['D4', 0.5], ['C4', 2],
  ];
  const BEAT = 0.44;

  function tone(freq, t, dur) {
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(0.14, dur * 0.95));
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.2;
    o2.connect(g2);
    g2.connect(g);
    o1.connect(g);
    const end = t + dur + 0.06;
    o1.start(t);
    o2.start(t);
    o1.stop(end);
    o2.stop(end);
  }

  function schedule() {
    if (!ctx || !playing) return;
    while (nextTime < ctx.currentTime + 0.65) {
      const [name, beats] = seq[idx % seq.length];
      const dur = beats * BEAT;
      if (N[name]) tone(N[name], nextTime, dur);
      nextTime += dur;
      idx++;
    }
  }

  async function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('当前浏览器不支持音频');
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') await ctx.resume();
    playing = true;
    nextTime = ctx.currentTime + 0.08;
    idx = 0;
    clearInterval(timer);
    timer = setInterval(schedule, 180);
    schedule();
  }

  function stop() {
    playing = false;
    clearInterval(timer);
    timer = 0;
    if (ctx && ctx.state === 'running') ctx.suspend();
  }

  return {
    get playing() {
      return playing;
    },
    start,
    stop,
  };
})();

btnMusic.addEventListener('click', async () => {
  if (MusicBox.playing) {
    MusicBox.stop();
    btnMusic.classList.remove('on');
    btnMusic.textContent = '♪ 音乐';
  } else {
    try {
      await MusicBox.start();
      btnMusic.classList.add('on');
      btnMusic.textContent = '♪ 关闭音乐';
    } catch (err) {
      setStatus('音乐启动失败：' + err.message, { error: true, lock: 2500 });
    }
  }
});

btnSave.addEventListener('click', () => {
  try {
    setStatus('正在生成画面…', { lock: 1200 });
    const url = scene.exportPNG('Merry Christmas', countdownLabel);
    shotImage.src = url;
    shotDownload.href = url;
    shotModal.hidden = false;
  } catch (err) {
    console.error(err);
    setStatus('保存失败：' + err.message, { error: true, lock: 3000 });
  }
});

$('#shotClose').addEventListener('click', () => {
  shotModal.hidden = true;
});
shotModal.addEventListener('click', (e) => {
  if (e.target === shotModal) shotModal.hidden = true;
});

/* ------------------------------------------------------------------ */
/* 主循环                                                              */
/* ------------------------------------------------------------------ */
let lastFrame = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000)) || 0;
  lastFrame = now;

  if (gestureOn) applyGesture(now, dt);

  scene.update(dt);
  updateMorphUI();
}

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */
if (new URLSearchParams(location.search).has('debug')) window.__ctScene = scene;

updateCountdown();
setInterval(updateCountdown, 60000);
applyTheme(loadTheme(), { save: false });
if (isWeChat) {
  $('#wechatTip').hidden = false;
  document.body.classList.add('has-wechat-tip');
  $('#wechatTipClose').addEventListener('click', () => {
    $('#wechatTip').hidden = true;
    document.body.classList.remove('has-wechat-tip');
  });
}
initPhotos().catch((err) => console.error('photo init failed', err));
requestAnimationFrame(frame);

// WebGL 上下文丢失时给出提示
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  setStatus('图形渲染被系统暂停 · 刷新页面即可恢复', { error: true });
});
