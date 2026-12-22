import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

export type BackgroundRemovalMethod =
  | 'mediapipe'
  | 'ai'
  | 'already-transparent'
  | 'local-fallback'
  | 'original';

export interface RemoveBackgroundResult {
  dataUrl: string;
  originalDataUrl: string;
  method: BackgroundRemovalMethod;
}

const DEFAULT_MAX_DIMENSION = 640;
const MEDIAPIPE_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const SELFIE_MULTICLASS_MODEL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
const SELFIE_SEGMENTER_MODEL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

interface CachedSegmenter {
  segmenter: ImageSegmenter;
  modelType: 'multiclass' | 'binary';
}

let cachedSegmenterPromise: Promise<CachedSegmenter> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Could not read file.'));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function drawResizedToCanvas(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDim) / width));
      width = maxDim;
    } else {
      width = Math.max(1, Math.round((width * maxDim) / height));
      height = maxDim;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
  }
  return canvas;
}

export async function resizeImageToPng(file: File, maxDim = DEFAULT_MAX_DIMENSION): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);
  const canvas = drawResizedToCanvas(img, maxDim);
  return canvas.toDataURL('image/png');
}

function hasExistingTransparency(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  let borderSamples = 0;
  let borderTransparent = 0;
  const stepX = Math.max(1, Math.floor(width / 40));
  const stepY = Math.max(1, Math.floor(height / 40));

  for (let x = 0; x < width; x += stepX) {
    const topIdx = x * 4 + 3;
    const botIdx = ((height - 1) * width + x) * 4 + 3;
    borderSamples += 2;
    if (data[topIdx] < 120) borderTransparent++;
    if (data[botIdx] < 120) borderTransparent++;
  }
  for (let y = 0; y < height; y += stepY) {
    const leftIdx = y * width * 4 + 3;
    const rightIdx = (y * width + (width - 1)) * 4 + 3;
    borderSamples += 2;
    if (data[leftIdx] < 120) borderTransparent++;
    if (data[rightIdx] < 120) borderTransparent++;
  }

  return borderSamples > 0 && borderTransparent / borderSamples >= 0.25;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function createSegmenterWithFallback(
  modelAssetPath: string,
  modelType: 'multiclass' | 'binary'
): Promise<CachedSegmenter> {
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);

  for (const delegate of ['GPU', 'CPU'] as const) {
    try {
      const segmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath,
          delegate,
        },
        runningMode: 'IMAGE',
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
      return { segmenter, modelType };
    } catch {
      // Try CPU delegate next
    }
  }
  throw new Error('Could not initialize ImageSegmenter');
}

function getPortraitSegmenter(): Promise<CachedSegmenter> {
  if (!cachedSegmenterPromise) {
    cachedSegmenterPromise = createSegmenterWithFallback(SELFIE_MULTICLASS_MODEL, 'multiclass').catch(
      () => createSegmenterWithFallback(SELFIE_SEGMENTER_MODEL, 'binary')
    );
    // Clear cache on failure so a subsequent upload can retry
    cachedSegmenterPromise.catch(() => {
      cachedSegmenterPromise = null;
    });
  }
  return cachedSegmenterPromise;
}

/**
 * Computes a clean foreground alpha value (0..1) from MediaPipe confidence masks,
 * supporting both the 6-class selfie_multiclass model (class 0 = background) and
 * the binary selfie_segmenter model.
 */
function buildForegroundMaskCanvas(
  sourceCanvas: HTMLCanvasElement,
  cached: CachedSegmenter
): HTMLCanvasElement | null {
  const result = cached.segmenter.segment(sourceCanvas);
  const masks = result.confidenceMasks;
  if (!masks || masks.length === 0) {
    result.close();
    return null;
  }

  try {
    const mask0 = masks[0];
    const maskW = mask0.width;
    const maskH = mask0.height;
    const values0 = mask0.getAsFloat32Array();
    const total = maskW * maskH;

    let fgValues: Float32Array;

    if (cached.modelType === 'multiclass' && masks.length >= 2) {
      // Class 0 is background probability; 1..5 are hair, body-skin, face-skin, clothes, others
      fgValues = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        fgValues[i] = Math.max(0, Math.min(1, 1 - values0[i]));
      }
    } else {
      // Binary model: verify whether mask[0] represents background or foreground via corner average
      const cornerAvg =
        (values0[0] +
          values0[maskW - 1] +
          values0[(maskH - 1) * maskW] +
          values0[maskH * maskW - 1]) *
        0.25;
      const centerVal = values0[Math.floor(maskH * 0.5) * maskW + Math.floor(maskW * 0.5)];
      const mask0IsBackground = cornerAvg > centerVal;

      fgValues = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        const raw = mask0IsBackground ? 1 - values0[i] : values0[i];
        fgValues[i] = Math.max(0, Math.min(1, raw));
      }
    }

    // Write soft alpha matte to mask-resolution canvas first, then smoothly upscale
    const smallMaskCanvas = document.createElement('canvas');
    smallMaskCanvas.width = maskW;
    smallMaskCanvas.height = maskH;
    const smallCtx = smallMaskCanvas.getContext('2d');
    if (!smallCtx) return null;

    const maskImgData = smallCtx.createImageData(maskW, maskH);
    const md = maskImgData.data;

    for (let i = 0; i < total; i++) {
      // Slight contrast tightening removes faint halo haze while preserving hair edge softness
      const refined = smoothstep(0.24, 0.72, fgValues[i]);
      const p = i * 4;
      md[p] = 255;
      md[p + 1] = 255;
      md[p + 2] = 255;
      md[p + 3] = Math.round(refined * 255);
    }
    smallCtx.putImageData(maskImgData, 0, 0);

    // Smoothly upscale mask to full portrait dimensions
    const fullMaskCanvas = document.createElement('canvas');
    fullMaskCanvas.width = sourceCanvas.width;
    fullMaskCanvas.height = sourceCanvas.height;
    const fullCtx = fullMaskCanvas.getContext('2d', { willReadFrequently: true });
    if (!fullCtx) return null;
    fullCtx.imageSmoothingEnabled = true;
    fullCtx.imageSmoothingQuality = 'high';
    fullCtx.drawImage(smallMaskCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height);

    return fullMaskCanvas;
  } finally {
    result.close();
  }
}

function applyMaskToSourceCanvas(
  sourceCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement
): { dataUrl: string; removedFraction: number } {
  const { width, height } = sourceCanvas;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx || !maskCtx) {
    return { dataUrl: sourceCanvas.toDataURL('image/png'), removedFraction: 0 };
  }

  outCtx.drawImage(sourceCanvas, 0, 0);
  const srcData = outCtx.getImageData(0, 0, width, height);
  const maskData = maskCtx.getImageData(0, 0, width, height).data;
  const pixels = srcData.data;

  // Estimate removed background fraction and average backdrop luminance for gentle edge cleanup
  let removedCount = 0;
  let totalPixels = width * height;
  let bgLumSum = 0;
  let bgLumCount = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const mAlpha = maskData[i + 3];
    if (mAlpha < 20) {
      removedCount++;
      bgLumSum += pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
      bgLumCount++;
    }
  }

  const avgBgLum = bgLumCount > 0 ? bgLumSum / bgLumCount : 128;

  for (let i = 0; i < pixels.length; i += 4) {
    const mAlpha = maskData[i + 3] / 255;
    if (mAlpha <= 0.02) {
      pixels[i + 3] = 0;
      continue;
    }

    // Tighten semi-transparent edge halo slightly against extreme white or black studio backdrops
    if (mAlpha < 0.92 && avgBgLum > 205) {
      // Slightly darken white-background bleed around hair/shoulders
      const factor = 0.85 + 0.15 * mAlpha;
      pixels[i] = Math.round(pixels[i] * factor);
      pixels[i + 1] = Math.round(pixels[i + 1] * factor);
      pixels[i + 2] = Math.round(pixels[i + 2] * factor);
    }

    pixels[i + 3] = Math.round(Math.min(255, pixels[i + 3] * mAlpha));
  }

  outCtx.putImageData(srcData, 0, 0);
  return {
    dataUrl: outCanvas.toDataURL('image/png'),
    removedFraction: totalPixels > 0 ? removedCount / totalPixels : 0,
  };
}

function sampleChromaGreenKey(
  data: Uint8ClampedArray,
  width: number,
  height: number
): [number, number, number] {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const pushIfGreenish = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 200) return;
    if (g > 110 && g > r + 28 && g > b + 28) {
      rs.push(r);
      gs.push(g);
      bs.push(b);
    }
  };

  const marginX = Math.max(1, Math.min(8, Math.floor(width * 0.03)));
  const marginY = Math.max(1, Math.min(8, Math.floor(height * 0.03)));
  const stepX = Math.max(1, Math.floor(width / 32));
  const stepY = Math.max(1, Math.floor(height / 32));

  for (let x = 0; x < width; x += stepX) {
    pushIfGreenish(x, marginY);
    pushIfGreenish(x, Math.max(0, Math.floor(height * 0.06)));
  }
  for (let y = 0; y < height; y += stepY) {
    pushIfGreenish(marginX, y);
    pushIfGreenish(width - 1 - marginX, y);
  }

  if (gs.length < 8) return [0, 255, 0];

  const median = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };

  return [median(rs), median(gs), median(bs)];
}

async function keyOutChromaGreenToPng(
  chromaDataUrl: string,
  targetWidth: number,
  targetHeight: number
): Promise<string> {
  const img = await loadImage(chromaDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return chromaDataUrl;

  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const data = imageData.data;
  const [kr, kg, kb] = sampleChromaGreenKey(data, targetWidth, targetHeight);
  const keyExcess = Math.max(80, kg - Math.max(kr, kb));

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 10) continue;

    const maxRB = Math.max(r, b);
    const excess = g - maxRB;
    const dist = Math.hypot(r - kr, g - kg, b - kb);
    const excessRatio = excess / keyExcess;
    let alpha = 1;

    if (excess > 18) {
      if (excessRatio >= 0.72 || dist < 92) {
        alpha = 0;
      } else if (excessRatio > 0.24) {
        alpha = 1 - smoothstep(0.24, 0.72, excessRatio);
      } else if (dist < 160 && excess > 28) {
        alpha = Math.min(alpha, smoothstep(92, 160, dist));
      }
    }

    if (excess > 0) {
      const spillStrength = alpha < 0.99 ? 1.0 : Math.min(1, excess / 45);
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g - excess * spillStrength)));
    }
    data[i + 3] = Math.round(alpha * a);
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

function fallbackCornerFloodFill(sourceCanvas: HTMLCanvasElement): string {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return sourceCanvas.toDataURL('image/png');

  ctx.drawImage(sourceCanvas, 0, 0);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const corners = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  const bgSamples: Array<[number, number, number]> = corners.map(([cx, cy]) => {
    const idx = (cy * width + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  });

  const avgR = bgSamples.reduce((s, c) => s + c[0], 0) / bgSamples.length;
  const avgG = bgSamples.reduce((s, c) => s + c[1], 0) / bgSamples.length;
  const avgB = bgSamples.reduce((s, c) => s + c[2], 0) / bgSamples.length;
  const maxSpread = bgSamples.reduce(
    (max, [r, g, b]) => Math.max(max, Math.hypot(r - avgR, g - avgG, b - avgB)),
    0
  );

  if (maxSpread > 65) {
    return sourceCanvas.toDataURL('image/png');
  }

  const threshold = 38;
  const softBand = 22;
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const colorDist = (idx: number) =>
    Math.hypot(data[idx] - avgR, data[idx + 1] - avgG, data[idx + 2] - avgB);

  for (let x = 0; x < width; x++) {
    if (colorDist(x * 4) < threshold + softBand) {
      visited[x] = 1;
      queue[tail++] = x;
    }
  }
  for (let y = 0; y < Math.floor(height * 0.85); y++) {
    const pLeft = y * width;
    if (!visited[pLeft] && colorDist(pLeft * 4) < threshold + softBand) {
      visited[pLeft] = 1;
      queue[tail++] = pLeft;
    }
    const pRight = y * width + (width - 1);
    if (!visited[pRight] && colorDist(pRight * 4) < threshold + softBand) {
      visited[pRight] = 1;
      queue[tail++] = pRight;
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const idx = p * 4;
    const d = colorDist(idx);

    if (d <= threshold) {
      data[idx + 3] = 0;
    } else if (d < threshold + softBand) {
      data[idx + 3] = Math.round(data[idx + 3] * ((d - threshold) / softBand));
      continue;
    } else {
      continue;
    }

    const x = p % width;
    const y = (p - x) / width;
    if (x > 0 && !visited[p - 1]) {
      visited[p - 1] = 1;
      queue[tail++] = p - 1;
    }
    if (x + 1 < width && !visited[p + 1]) {
      visited[p + 1] = 1;
      queue[tail++] = p + 1;
    }
    if (y > 0 && !visited[p - width]) {
      visited[p - width] = 1;
      queue[tail++] = p - width;
    }
    if (y + 1 < height && !visited[p + width]) {
      visited[p + width] = 1;
      queue[tail++] = p + width;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Automatically resizes an uploaded portrait image and removes its background to return
 * a clean transparent PNG cutout.
 *
 * Strategy:
 * 1. Skip if the uploaded PNG/WebP already has transparent edges.
 * 2. Run on-device MediaPipe Selfie Multiclass segmentation (works even for dark suits
 *    on pure black backgrounds, zero API key required, instant on AI Studio & Vercel).
 * 3. Fall back to server-side Gemini chroma-key isolation (/api/remove-bg) if available.
 * 4. Fall back to edge-connected flood fill for plain solid-color backgrounds.
 */
export async function removeImageBackground(
  file: File,
  maxDim = DEFAULT_MAX_DIMENSION
): Promise<RemoveBackgroundResult> {
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);
  const sourceCanvas = drawResizedToCanvas(img, maxDim);
  const originalDataUrl = sourceCanvas.toDataURL('image/png');

  if (hasExistingTransparency(sourceCanvas)) {
    return {
      dataUrl: originalDataUrl,
      originalDataUrl,
      method: 'already-transparent',
    };
  }

  // Tier 1: On-device MediaPipe AI portrait segmentation (no API key needed)
  try {
    const segmenter = await getPortraitSegmenter();
    const maskCanvas = buildForegroundMaskCanvas(sourceCanvas, segmenter);
    if (maskCanvas) {
      const { dataUrl, removedFraction } = applyMaskToSourceCanvas(sourceCanvas, maskCanvas);
      // Accept cutout only if a meaningful background region was removed (not wiping entire subject)
      if (removedFraction >= 0.05 && removedFraction <= 0.92) {
        return {
          dataUrl,
          originalDataUrl,
          method: 'mediapipe',
        };
      }
    }
  } catch {
    // Proceed to server AI or local fallback
  }

  // Tier 2: Optional server-side Gemini chroma-key cutout (/api/remove-bg)
  try {
    const apiInputDataUrl = sourceCanvas.toDataURL('image/jpeg', 0.9);
    const res = await fetch('/api/remove-bg', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FSD-Web-Studio',
      },
      body: JSON.stringify({ imageDataUrl: apiInputDataUrl }),
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        ok?: boolean;
        imageDataUrl?: string;
      };
      if (payload?.ok && payload.imageDataUrl) {
        const cutoutPng = await keyOutChromaGreenToPng(
          payload.imageDataUrl,
          sourceCanvas.width,
          sourceCanvas.height
        );
        return {
          dataUrl: cutoutPng,
          originalDataUrl,
          method: 'ai',
        };
      }
    }
  } catch {
    // Proceed to local solid-background fallback
  }

  // Tier 3: Corner flood-fill fallback for simple solid studio backgrounds
  const fallbackPng = fallbackCornerFloodFill(sourceCanvas);
  return {
    dataUrl: fallbackPng,
    originalDataUrl,
    method: fallbackPng !== originalDataUrl ? 'local-fallback' : 'original',
  };
}
