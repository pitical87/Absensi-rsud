import { FaceDetector, FilesetResolver } from "@mediapipe/tasks-vision";

let detectorPromise: Promise<FaceDetector> | null = null;
let lastVideoTimestamp = -1;
let lastVideoTime = -1;
let lastDetectionResult = false;

const DETECTOR_TIMEOUT_MS = 8_000;

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

function isVerySlowNetwork(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (
    navigator as Navigator & { connection?: NetworkInformationLike }
  ).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === "slow-2g" || conn.effectiveType === "2g";
}

async function isMediapipeCached(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const match = await caches.match("/mediapipe/blaze_face_short_range.tflite");
    return Boolean(match);
  } catch {
    return false;
  }
}

async function createDetector(): Promise<FaceDetector> {
  // Pada jaringan sangat lambat (2G / hemat data), jangan mengunduh 14 MB WASM
  // jika belum ada di cache SW agar bandwidth tidak tersumbat saat kirim absen.
  if (isVerySlowNetwork() && !(await isMediapipeCached())) {
    throw new Error("Skip MediaPipe download on very slow network");
  }

  const loadTask = (async () => {
    const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");

    // Gunakan CPU (XNNPACK WASM SIMD) agar bebas jeda kompilasi shader WebGL
    // di ponsel/Safari dan tidak memunculkan warning WebGL di console.
    return await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "/mediapipe/blaze_face_short_range.tflite",
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.5,
    });
  })();

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutTask = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Face detector init timeout")),
      DETECTOR_TIMEOUT_MS,
    );
  });

  try {
    return await Promise.race([loadTask, timeoutTask]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function getFaceDetector(): Promise<FaceDetector> {
  if (!detectorPromise) {
    detectorPromise = createDetector().catch((err) => {
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

/**
 * Mulai unduh & inisialisasi WASM + model di latar belakang (mis. saat Step 0 GPS)
 * sehingga ketika masuk ke Step 1 Selfie deteksi wajah langsung siap tanpa tunggu.
 */
export function preloadFaceDetector(): void {
  getFaceDetector().catch(() => {});
}

export function resetFaceDetectionState(): void {
  lastVideoTime = -1;
  lastDetectionResult = false;
}

/**
 * Jalankan deteksi wajah pada elemen video yang sedang aktif.
 * Mengembalikan true jika ada minimal satu wajah utama (lebar >= 14% lebar video).
 */
export function detectFaceInVideo(
  detector: FaceDetector,
  video: HTMLVideoElement,
  force = false,
): boolean {
  if (
    video.readyState < 2 ||
    video.videoWidth === 0 ||
    video.videoHeight === 0
  ) {
    return false;
  }

  // Lewati frame identik agar tidak membuang CPU di ponsel
  if (!force && video.currentTime === lastVideoTime) {
    return lastDetectionResult;
  }
  lastVideoTime = video.currentTime;

  // MediaPipe detectForVideo mewajibkan timestamp selalu bertambah (strictly increasing)
  const now = Math.floor(performance.now());
  const timestamp = now <= lastVideoTimestamp ? lastVideoTimestamp + 1 : now;
  lastVideoTimestamp = timestamp;

  const result = detector.detectForVideo(video, timestamp);
  const minFaceWidth = video.videoWidth * 0.14;

  lastDetectionResult = result.detections.some(
    (d) => (d.boundingBox?.width ?? 0) >= minFaceWidth,
  );

  return lastDetectionResult;
}
