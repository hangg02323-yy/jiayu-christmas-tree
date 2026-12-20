// 摄像头 + MediaPipe HandLandmarker 手势识别（全部在浏览器本地运行）
import { FilesetResolver, HandLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const WASM_URL = new URL('../vendor/mediapipe/wasm/', import.meta.url).href;
const MODEL_URL = new URL('../assets/hand_landmarker.task', import.meta.url).href;

const DEFAULT_ASPECT = 4 / 3;

// 在 b 点量 a-b-c 的夹角（度）：180° 表示伸直，0° 表示完全折回
function angleAt(a, b, c) {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const len = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (len < 1e-8) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / len));
  return (Math.acos(cos) * 180) / Math.PI;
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
    this.aspect = DEFAULT_ASPECT;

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
    if (this.video.videoWidth && this.video.videoHeight) {
      this.aspect = this.video.videoWidth / this.video.videoHeight;
    }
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
    if (this.video.videoWidth && this.video.videoHeight) {
      this.aspect = this.video.videoWidth / this.video.videoHeight;
    }

    if (!landmarks) {
      if (now - this.lastSeenAt > 350) {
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
    this._analyze(landmarks, this.aspect);
    this._drawOverlay(landmarks);
  }

  _analyze(lm, aspect = DEFAULT_ASPECT) {
    // 把 MediaPipe 的归一化坐标按视频宽高比拉成等比坐标，
    // 否则 4:3 / 竖屏画面会把手指角度和距离算歪
    const a = aspect || DEFAULT_ASPECT;
    const pts = lm.map((p) => ({ x: p.x * a, y: p.y }));
    const d = (i, j) => Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);

    const scale = Math.max(0.02, d(0, 9));

    // 四指在近端指节（PIP）的弯曲角度：越接近 180° 越直，越小越弯
    const fingers = [
      [5, 6, 8],   // 食指 MCP-PIP-TIP
      [9, 10, 12], // 中指
      [13, 14, 16],// 无名指
      [17, 18, 20],// 小指
    ];
    const curl = fingers.map(([mcp, pip, tip]) =>
      angleAt(pts[mcp], pts[pip], pts[tip])
    );
    const extArr = curl.map((deg) => deg > 140);
    const extended = extArr.filter(Boolean).length;

    // 比耶 ✌️：食指中指伸直，无名指小指收拢（用角度判断，不受手指长短/透视影响）
    const peace = extArr[0] && extArr[1] && !extArr[2] && !extArr[3];

    // 捏合：拇指尖到食指尖的距离（按手掌大小归一化）
    const thumbIndex = d(4, 8) / scale;
    this.pinchDist = thumbIndex;

    // 食指指尖要伸到食指指根之外才算捏合，避免握拳时拇指食指贴近误判
    const indexOut = d(8, 0) > d(5, 0) * 0.94;

    // 捏合滞回
    if (peace) {
      this.pinchActive = false;
    } else if (this.pinchActive) {
      if (thumbIndex > 0.58 || !indexOut) this.pinchActive = false;
    } else if (thumbIndex < 0.4 && indexOut) {
      this.pinchActive = true;
    }

    // 掌心位置（原始归一化坐标），轻微平滑后用于旋转
    let px = 0;
    let py = 0;
    const ids = [0, 5, 9, 13, 17];
    for (const id of ids) {
      px += lm[id].x;
      py += lm[id].y;
    }
    px /= ids.length;
    py /= ids.length;
    this.palmX = this.prevPalmX === null ? px : this.palmX + (px - this.palmX) * 0.55;
    this.palmY = py;
    if (this.prevPalmX !== null) {
      this.deltaX = this.palmX - this.prevPalmX;
    }
    this.prevPalmX = this.palmX;

    if (peace) this.state = 'peace';
    else if (this.pinchActive) this.state = 'pinch';
    else if (extended >= 3) this.state = 'open';
    else if (extended <= 1) this.state = 'fist';
    else this.state = 'none';

    this.debug = {
      curl: curl.map((v) => Math.round(v)),
      thumbIndex: +thumbIndex.toFixed(2),
      extended,
    };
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
