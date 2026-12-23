import { useEffect, useState } from 'react';
import { ASSETS } from '../data/content';

export interface SpriteResult {
  canvas: HTMLCanvasElement | null;
  dataUrl: string | null;
  ready: boolean;
}

let cachedCanvas: HTMLCanvasElement | null = null;
let cachedDataUrl: string | null = null;
let pendingPromise: Promise<{ canvas: HTMLCanvasElement; dataUrl: string }> | null = null;

function isNearWhite(r: number, g: number, b: number): boolean {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return minC > 228 && maxC - minC < 26;
}

function createCutoutSprite(img: HTMLImageElement): { canvas: HTMLCanvasElement; dataUrl: string } {
  const maxDim = 560;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 500) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas, dataUrl: ASSETS.character };
  }

  ctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const push = (idx: number) => {
      if (idx < 0 || idx >= total || visited[idx]) return;
      const p = idx * 4;
      if (isNearWhite(data[p], data[p + 1], data[p + 2])) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      push(x);
      push((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      push(y * w);
      push(y * w + (w - 1));
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) push(idx - 1);
      if (x < w - 1) push(idx + 1);
      if (y > 0) push(idx - w);
      if (y < h - 1) push(idx + w);
    }

    // Clear flood-filled exterior background pixels
    for (let i = 0; i < total; i++) {
      if (visited[i]) {
        data[i * 4 + 3] = 0;
      }
    }

    // Soften 1px fringe around cutout edge so there is no harsh white halo
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (visited[idx]) continue;
        const p = idx * 4;
        const nearBg =
          visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
        if (nearBg) {
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const brightness = (r + g + b) / 3;
          if (brightness > 215 && Math.max(r, g, b) - Math.min(r, g, b) < 35) {
            data[p + 3] = Math.round(data[p + 3] * 0.25);
          } else if (brightness > 190 && Math.max(r, g, b) - Math.min(r, g, b) < 35) {
            data[p + 3] = Math.round(data[p + 3] * 0.65);
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Crop tight to opaque bounds for crisp positioning on canvas and cards
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const cropped = document.createElement('canvas');
      cropped.width = cw;
      cropped.height = ch;
      const cctx = cropped.getContext('2d');
      if (cctx) {
        cctx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
        return { canvas: cropped, dataUrl: cropped.toDataURL('image/png') };
      }
    }

    return { canvas, dataUrl: canvas.toDataURL('image/png') };
  } catch {
    return { canvas, dataUrl: ASSETS.character };
  }
}

export function loadHeroSprite(): Promise<{ canvas: HTMLCanvasElement; dataUrl: string }> {
  if (cachedCanvas && cachedDataUrl) {
    return Promise.resolve({ canvas: cachedCanvas, dataUrl: cachedDataUrl });
  }
  if (pendingPromise) return pendingPromise;

  pendingPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const result = createCutoutSprite(img);
      cachedCanvas = result.canvas;
      cachedDataUrl = result.dataUrl;
      resolve(result);
    };
    img.onerror = () => {
      const fallback = document.createElement('canvas');
      fallback.width = 1;
      fallback.height = 1;
      resolve({ canvas: fallback, dataUrl: ASSETS.character });
    };
    img.src = ASSETS.character;
  });

  return pendingPromise;
}

export function useHeroSprite(): SpriteResult {
  const [state, setState] = useState<SpriteResult>({
    canvas: cachedCanvas,
    dataUrl: cachedDataUrl,
    ready: Boolean(cachedCanvas && cachedDataUrl),
  });

  useEffect(() => {
    if (cachedCanvas && cachedDataUrl) return;
    let active = true;
    loadHeroSprite().then((res) => {
      if (!active) return;
      setState({
        canvas: res.canvas,
        dataUrl: res.dataUrl,
        ready: true,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
