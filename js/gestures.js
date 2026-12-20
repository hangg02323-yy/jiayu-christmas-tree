// 摄像头 + MediaPipe HandLandmarker 手势识别（全部在浏览器本地运行）
import { FilesetResolver, HandLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const WASM_URL = new URL('../vendor/mediapipe/wasm/', import.meta.url).href;
const MODEL_URL = new URL('../assets/hand_landmarker.task', import.meta.url).href;

function dist(lm, a, b) {
  const dx = lm[a].x - lm[b].x;
  const dy = lm[a].y - lm[b].y;
  const dz = (lm[a].z || 0) - (lm[b].z || 0);
  return Math.hypot(dx, dy, dz);
}

export class HandController {
  constructor({ video, overlay, onLandmarks } = {}) {
    this.video = video;
    this.overlay = overlay;
    this.onLandmarks = onLandmarks;

    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.loading = false;

    this.lastVideoTime = -1;
    this.lastDetectAt = 0;
    this.lastSeenAt = 0;

    // 对外的识别状态
    this.state = 'none';       // none | fist | open | pinch | peace
    this.present = false;
    this.palmX = 0.5;          // 平滑后的掌心 x（原始视频坐标）
    this.palmY = 0.5;
    this.prevPalmX = null;     // 上一帧掌心 x，用于旋转
    this.deltaX = 0;           // 本帧掌心横向位移（未乘系数）
    this.confidence = 0;

    // 捏合的滞回
    this.pinchActive = false;
    this.pinchDist = 1;

    this._ctx = overlay ? overlay.getContext('2d') : null;
  }

  async init() {
    if (this.landmarker) return;
    if (this.loading) return;
    this.loading = true;
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      const base = { modelAssetPath: MODEL_URL };
      const options = {
        baseOptions: { ...base, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };
      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, options);
      } catch (err) {
        // 有的平板浏览器 GPU 委托不可用，退回 CPU
        options.baseOptions.delegate = 'CPU';
        this.landmarker = await HandLandmarker.createFromOptions(vision, options);
      }
      this.running = true;
    } finally {
      this.loading = false;
    }
  }

  async startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('浏览器不支持摄像头，或页面不是 HTTPS');
    }
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 30 },
      },
    });
    this.video.srcObject = this.stream;
    this.video.setAttribute('playsinline', '');
    this.video.muted = true;
    await this.video.play();
    this.lastVideoTime = -1;
  }

  async start() {
    await this.startCamera();
    await this.init();
    this.running = true;
  }

  stop() {
    this.running = false;
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    this.video.srcObject = null;
    this.present = false;
    this.state = 'none';
    this.prevPalmX = null;
    this.pinchActive = false;
  }

  // 每帧调用；检测节流到约 30fps
  update(now) {
    this.deltaX = 0;
    if (!this.running || !this.landmarker || !this.video) return;
    if (this.video.readyState < 2) return;
    if (now - this.lastDetectAt < 28) return;
    if (this.video.currentTime === this.lastVideoTime) return;
    this.lastDetectAt = now;
    this.lastVideoTime = this.video.currentTime;

    let result;
    try {
      result = this.landmarker.detectForVideo(this.video, now);
    } catch (err) {
      return;
    }
    const landmarks = result && result.landmarks && result.landmarks[0];

    if (!landmarks) {
      if (now - this.lastSeenAt > 260) {
        this.present = false;
        this.state = 'none';
        this.prevPalmX = null;
        this.pinchActive = false;
        this.pinchDist = 1;
      }
      this._drawOverlay(null);
      return;
    }

    this.lastSeenAt = now;
    this.present = true;
    this._analyze(landmarks);
    this._drawOverlay(landmarks);
  }

  _analyze(lm) {
    const wrist = lm[0];
    const mcp = lm[9];
    const scale = Math.max(0.02, dist(lm, 0, 9));

    // 掌心中心（手腕 + 四个指根）
    let pcx = 0;
    let pcy = 0;
    let pcz = 0;
    for (const id of [0, 5, 9, 13, 17]) {
      pcx += lm[id].x;
      pcy += lm[id].y;
      pcz += lm[id].z || 0;
    }
    pcx /= 5;
    pcy /= 5;
    pcz /= 5;
    const palmD = (id) =>
      Math.hypot(lm[id].x - pcx, lm[id].y - pcy, (lm[id].z || 0) - pcz);

    // 四指（食指、中指、无名指、小指）是否伸直：
    // 指尖离掌心中心的距离 / 手掌大小，比「指尖 vs 指节」更抗抖动
    const tipRatios = [8, 12, 16, 20].map((tip) => palmD(tip) / scale);
    const extFingers = tipRatios.map((r) => r > 1.15);
    const extended = extFingers.filter(Boolean).length;

    const thumbIndex = dist(lm, 4, 8) / scale;
    this.pinchDist = thumbIndex;

    // 比耶 ✌️：食指和中指明显伸直，无名指和小指没有明显伸出（放宽到 1.35，
    // 真实的比耶手势里无名指常常会稍微露出来一点）
    const peace =
      tipRatios[0] > 1.35 &&
      tipRatios[1] > 1.35 &&
      tipRatios[2] < 1.35 &&
      tipRatios[3] < 1.35;

    // 食指指尖要伸出手掌（超过指根）才算「捏合」，避免握拳时拇指和食指
    // 靠在一起被误判成拿照片
    const indexOut = dist(lm, 8, 0) > dist(lm, 5, 0) * 0.98;

    // 捏合滞回
    if (peace) {
      this.pinchActive = false;
    } else if (this.pinchActive) {
      if (thumbIndex > 0.52 || !indexOut) this.pinchActive = false;
    } else if (thumbIndex < 0.36 && indexOut) {
      this.pinchActive = true;
    }

    // 掌心位置（手腕 + 四个指根平均）
    let px = 0;
    let py = 0;
    const ids = [0, 5, 9, 13, 17];
    for (const id of ids) {
      px += lm[id].x;
      py += lm[id].y;
    }
    px /= ids.length;
    py /= ids.length;
    this.palmX = px;
    this.palmY = py;

    if (this.prevPalmX !== null) {
      this.deltaX = px - this.prevPalmX;
    }
    this.prevPalmX = px;

    if (peace) this.state = 'peace';
    else if (this.pinchActive) this.state = 'pinch';
    else if (extended >= 4) this.state = 'open';
    else if (extended <= 1) this.state = 'fist';
    else this.state = 'none';

    this.confidence = 1;
  }

  _drawOverlay(landmarks) {
    const canvas = this.overlay;
    if (!canvas || !this._ctx) return;
    const ctx = this._ctx;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!landmarks) return;

    const links = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [17, 18], [18, 19], [19, 20],
      [0, 17],
    ];
    ctx.strokeStyle = 'rgba(255,224,160,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [a, b] of links) {
      // 镜像绘制，与前置摄像头预览一致
      ctx.moveTo((1 - landmarks[a].x) * w, landmarks[a].y * h);
      ctx.lineTo((1 - landmarks[b].x) * w, landmarks[b].y * h);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (const p of landmarks) {
      ctx.beginPath();
      ctx.arc((1 - p.x) * w, p.y * h, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
