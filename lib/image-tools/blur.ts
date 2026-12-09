/**
 * Pixel-accurate blur, mosaic, frosted glare, and solid redaction engine.
 *
 * All pixel transforms run on raw RGBA buffers with no dependency on
 * ctx.filter, so output is identical across Chrome, Firefox, Safari, main
 * thread canvases, and OffscreenCanvas Web Workers.
 */

import type { Dimensions, Point } from "./types";

export type BlurStyle = "gaussian" | "mosaic" | "box" | "frosted" | "solid";

export type BlurShape = "rectangle" | "ellipse" | "brush";

export type BlurMode = "regions" | "full";

export interface BlurRegion {
  id: string;
  shape: BlurShape;
  style: BlurStyle;
  /** Bounding box in source pixels (for rectangle / ellipse). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Freehand brush stroke points in source pixels (for brush). */
  points?: Point[];
  /** Brush diameter in source pixels (for brush). */
  brushSize?: number;
  /** Blur radius (gaussian/box/frosted) or block size (mosaic) in source pixels. */
  radius: number;
  /** Corner radius in source pixels (rectangle only). */
  cornerRadius: number;
  /** Soft edge feather in source pixels (0 = sharp edge). */
  feather: number;
  /** Frosted glare intensity 0-100 (frosted style only). */
  glare: number;
  /** Fill colour hex (solid style only). */
  color: string;
}

export interface FullBlurConfig {
  style: BlurStyle;
  radius: number;
  glare: number;
  color: string;
}

export interface BlurOptions {
  mode: BlurMode;
  regions: BlurRegion[];
  /** When true in "regions" mode, blurs everything outside the regions instead. */
  invert: boolean;
  full: FullBlurConfig;
}

export const MIN_BLUR_REGION_SIZE = 12;

export const BLUR_RADIUS_LIMITS: Record<
  BlurStyle,
  { min: number; max: number; default: number }
> = {
  gaussian: { min: 2, max: 60, default: 16 },
  mosaic: { min: 4, max: 48, default: 14 },
  box: { min: 2, max: 40, default: 12 },
  frosted: { min: 4, max: 50, default: 18 },
  solid: { min: 1, max: 1, default: 1 },
};

export const DEFAULT_FULL_BLUR: FullBlurConfig = {
  style: "gaussian",
  radius: 16,
  glare: 35,
  color: "#0f172a",
};

export function clampBlurRadius(style: BlurStyle, radius: number): number {
  const limits = BLUR_RADIUS_LIMITS[style];
  if (!Number.isFinite(radius)) return limits.default;
  return Math.max(limits.min, Math.min(limits.max, Math.round(radius)));
}

export function clampGlare(glare: number): number {
  if (!Number.isFinite(glare)) return 35;
  return Math.max(0, Math.min(100, Math.round(glare)));
}

export function parseHexColor(hex: string): [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = Number.parseInt(cleaned[0] + cleaned[0], 16);
    const g = Number.parseInt(cleaned[1] + cleaned[1], 16);
    const b = Number.parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return [15, 23, 42];
}

export function clampBlurRect(
  rect: { x: number; y: number; width: number; height: number },
  source: Dimensions,
  minSize = MIN_BLUR_REGION_SIZE
): { x: number; y: number; width: number; height: number } {
  const maxW = Math.max(1, source.width);
  const maxH = Math.max(1, source.height);
  const minW = Math.min(minSize, maxW);
  const minH = Math.min(minSize, maxH);

  const width = Math.max(minW, Math.min(maxW, Math.round(rect.width)));
  const height = Math.max(minH, Math.min(maxH, Math.round(rect.height)));
  const x = Math.max(0, Math.min(maxW - width, Math.round(rect.x)));
  const y = Math.max(0, Math.min(maxH - height, Math.round(rect.y)));

  return { x, y, width, height };
}

export function brushStrokeBounds(
  points: Point[],
  brushSize: number,
  source: Dimensions
): { x: number; y: number; width: number; height: number } | null {
  if (points.length === 0) return null;
  const half = Math.max(1, brushSize / 2);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }

  const x = Math.max(0, Math.floor(minX - half));
  const y = Math.max(0, Math.floor(minY - half));
  const right = Math.min(source.width, Math.ceil(maxX + half));
  const bottom = Math.min(source.height, Math.ceil(maxY + half));

  if (right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}

export function computeMosaicGrid(
  width: number,
  height: number,
  blockSize: number
): { columns: number; rows: number } {
  if (width <= 0 || height <= 0) return { columns: 0, rows: 0 };
  const block = Math.max(1, Math.round(blockSize));
  return {
    columns: Math.ceil(width / block),
    rows: Math.ceil(height / block),
  };
}

/**
 * Peter Kovesi's box sizes for a 3-pass box blur that closely approximates
 * a Gaussian kernel of standard deviation `sigma`.
 */
export function gaussianBoxRadii(radius: number): [number, number, number] {
  const sigma = Math.max(0.5, radius * 0.5);
  const n = 3;
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal);
  if (wl % 2 === 0) wl -= 1;
  wl = Math.max(1, wl);
  const wu = wl + 2;

  const mIdeal =
    (12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4);
  const m = Math.round(mIdeal);

  const widths: number[] = [];
  for (let i = 0; i < n; i++) {
    widths.push(i < m ? wl : wu);
  }
  return [
    Math.max(1, (widths[0] - 1) >> 1),
    Math.max(1, (widths[1] - 1) >> 1),
    Math.max(1, (widths[2] - 1) >> 1),
  ];
}

/**
 * Single separable horizontal + vertical O(W*H) sliding-window box blur pass.
 * Clamps edge pixels so borders never darken.
 */
function boxBlurPass(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  tmp: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(1, Math.floor(radius));
  const diameter = r * 2 + 1;
  const inv = 1 / diameter;

  // Horizontal pass: src -> tmp
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;

    for (let dx = -r; dx <= r; dx++) {
      const sx = Math.max(0, Math.min(width - 1, dx));
      const idx = rowOffset + sx * 4;
      sr += src[idx];
      sg += src[idx + 1];
      sb += src[idx + 2];
      sa += src[idx + 3];
    }

    for (let x = 0; x < width; x++) {
      const out = rowOffset + x * 4;
      tmp[out] = Math.round(sr * inv);
      tmp[out + 1] = Math.round(sg * inv);
      tmp[out + 2] = Math.round(sb * inv);
      tmp[out + 3] = Math.round(sa * inv);

      const removeX = Math.max(0, x - r);
      const addX = Math.min(width - 1, x + r + 1);
      const remIdx = rowOffset + removeX * 4;
      const addIdx = rowOffset + addX * 4;

      sr += src[addIdx] - src[remIdx];
      sg += src[addIdx + 1] - src[remIdx + 1];
      sb += src[addIdx + 2] - src[remIdx + 2];
      sa += src[addIdx + 3] - src[remIdx + 3];
    }
  }

  // Vertical pass: tmp -> dst
  for (let x = 0; x < width; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;

    for (let dy = -r; dy <= r; dy++) {
      const sy = Math.max(0, Math.min(height - 1, dy));
      const idx = (sy * width + x) * 4;
      sr += tmp[idx];
      sg += tmp[idx + 1];
      sb += tmp[idx + 2];
      sa += tmp[idx + 3];
    }

    for (let y = 0; y < height; y++) {
      const out = (y * width + x) * 4;
      dst[out] = Math.round(sr * inv);
      dst[out + 1] = Math.round(sg * inv);
      dst[out + 2] = Math.round(sb * inv);
      dst[out + 3] = Math.round(sa * inv);

      const removeY = Math.max(0, y - r);
      const addY = Math.min(height - 1, y + r + 1);
      const remIdx = (removeY * width + x) * 4;
      const addIdx = (addY * width + x) * 4;

      sr += tmp[addIdx] - tmp[remIdx];
      sg += tmp[addIdx + 1] - tmp[remIdx + 1];
      sb += tmp[addIdx + 2] - tmp[remIdx + 2];
      sa += tmp[addIdx + 3] - tmp[remIdx + 3];
    }
  }
}

export function applyBoxBlurToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(data);
  if (width <= 0 || height <= 0 || radius < 1) return output;
  const tmp = new Uint8ClampedArray(data.length);
  boxBlurPass(data, output, tmp, width, height, Math.round(radius));
  return output;
}

export function applyGaussianBlurToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(data);
  if (width <= 0 || height <= 0 || radius < 1) return output;
  const radii = gaussianBoxRadii(radius);
  const scratch = new Uint8ClampedArray(data.length);
  const tmp = new Uint8ClampedArray(data.length);

  // Pass 1: data -> output, Pass 2: output -> scratch, Pass 3: scratch -> output
  boxBlurPass(data, output, tmp, width, height, radii[0]);
  boxBlurPass(output, scratch, tmp, width, height, radii[1]);
  boxBlurPass(scratch, output, tmp, width, height, radii[2]);
  return output;
}

export function applyMosaicToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  blockSize: number
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(data.length);
  if (width <= 0 || height <= 0) return output;
  const block = Math.max(1, Math.round(blockSize));

  for (let by = 0; by < height; by += block) {
    const endY = Math.min(height, by + block);
    for (let bx = 0; bx < width; bx += block) {
      const endX = Math.min(width, bx + block);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      let count = 0;

      for (let y = by; y < endY; y++) {
        const row = y * width * 4;
        for (let x = bx; x < endX; x++) {
          const idx = row + x * 4;
          sr += data[idx];
          sg += data[idx + 1];
          sb += data[idx + 2];
          sa += data[idx + 3];
          count += 1;
        }
      }

      const r = Math.round(sr / count);
      const g = Math.round(sg / count);
      const b = Math.round(sb / count);
      const a = Math.round(sa / count);

      for (let y = by; y < endY; y++) {
        const row = y * width * 4;
        for (let x = bx; x < endX; x++) {
          const idx = row + x * 4;
          output[idx] = r;
          output[idx + 1] = g;
          output[idx + 2] = b;
          output[idx + 3] = a;
        }
      }
    }
  }

  return output;
}

/**
 * Frosted glass / glare style: smooth Gaussian blur with a translucent white
 * frost lift and a subtle diagonal specular glare highlight.
 */
export function applyFrostedGlareToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  glare: number
): Uint8ClampedArray {
  const blurred = applyGaussianBlurToRgba(data, width, height, radius);
  const strength = clampGlare(glare) / 100;
  if (strength <= 0) return blurred;

  const baseFrost = strength * 0.22;
  const sheenPeak = strength * 0.32;
  const maxSpan = Math.max(1, width + height);

  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      // Soft diagonal specular highlight centred along the top-left to bottom-right band.
      const diag = (x + y) / maxSpan;
      const band = Math.exp(-Math.pow((diag - 0.38) / 0.22, 2));
      const lift = Math.min(0.65, baseFrost + band * sheenPeak);
      const idx = row + x * 4;
      blurred[idx] = Math.round(blurred[idx] + (255 - blurred[idx]) * lift);
      blurred[idx + 1] = Math.round(
        blurred[idx + 1] + (255 - blurred[idx + 1]) * lift
      );
      blurred[idx + 2] = Math.round(
        blurred[idx + 2] + (255 - blurred[idx + 2]) * lift
      );
    }
  }

  return blurred;
}

export function applySolidRedactToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  color: string
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(width * height * 4);
  const [r, g, b] = parseHexColor(color);
  for (let i = 0; i < output.length; i += 4) {
    output[i] = r;
    output[i + 1] = g;
    output[i + 2] = b;
    output[i + 3] = data[i + 3] === 0 ? 0 : 255;
  }
  return output;
}

/**
 * Replaces pixels in `base` with `effect` according to `maskAlpha` (0-255 per
 * pixel), preserving original alpha instead of double-compositing translucent
 * pixels over themselves.
 */
export function blendMaskedRgba(
  base: Uint8ClampedArray,
  effect: Uint8ClampedArray,
  maskAlpha: Uint8ClampedArray,
  invertMask = false
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(base.length);
  const pixelCount = maskAlpha.length;
  for (let p = 0; p < pixelCount; p++) {
    const rawM = maskAlpha[p];
    const m = invertMask ? 255 - rawM : rawM;
    const idx = p * 4;
    if (m === 0) {
      output[idx] = base[idx];
      output[idx + 1] = base[idx + 1];
      output[idx + 2] = base[idx + 2];
      output[idx + 3] = base[idx + 3];
    } else if (m === 255) {
      output[idx] = effect[idx];
      output[idx + 1] = effect[idx + 1];
      output[idx + 2] = effect[idx + 2];
      output[idx + 3] = effect[idx + 3];
    } else {
      const t = m / 255;
      const invT = 1 - t;
      output[idx] = Math.round(base[idx] * invT + effect[idx] * t);
      output[idx + 1] = Math.round(base[idx + 1] * invT + effect[idx + 1] * t);
      output[idx + 2] = Math.round(base[idx + 2] * invT + effect[idx + 2] * t);
      output[idx + 3] = Math.round(base[idx + 3] * invT + effect[idx + 3] * t);
    }
  }
  return output;
}

export function applyStyleToRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  config: { style: BlurStyle; radius: number; glare: number; color: string }
): Uint8ClampedArray {
  // Honour scaled preview radii down to 1px rather than forcing UI minimums.
  const radius = Number.isFinite(config.radius)
    ? Math.max(1, Math.min(BLUR_RADIUS_LIMITS[config.style].max, Math.round(config.radius)))
    : BLUR_RADIUS_LIMITS[config.style].default;
  switch (config.style) {
    case "gaussian":
      return applyGaussianBlurToRgba(data, width, height, radius);
    case "box":
      return applyBoxBlurToRgba(data, width, height, radius);
    case "mosaic":
      return applyMosaicToRgba(data, width, height, radius);
    case "frosted":
      return applyFrostedGlareToRgba(data, width, height, radius, config.glare);
    case "solid":
      return applySolidRedactToRgba(data, width, height, config.color);
  }
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

function createScratchCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function getContext(canvas: AnyCanvas): AnyContext {
  const ctx = canvas.getContext("2d") as AnyContext | null;
  if (!ctx) throw new Error("Failed to acquire 2D context for blur");
  return ctx;
}

function traceRoundedRect(
  ctx: AnyContext,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  if (r === 0) {
    ctx.rect(x, y, width, height);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRegionMask(
  ctx: AnyContext,
  region: BlurRegion,
  offsetX: number,
  offsetY: number
): void {
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";

  if (region.shape === "rectangle") {
    traceRoundedRect(
      ctx,
      region.x - offsetX,
      region.y - offsetY,
      region.width,
      region.height,
      region.cornerRadius
    );
    ctx.fill();
    return;
  }

  if (region.shape === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(
      region.x - offsetX + region.width / 2,
      region.y - offsetY + region.height / 2,
      region.width / 2,
      region.height / 2,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    return;
  }

  const points = region.points ?? [];
  if (points.length === 0) return;
  const diameter = Math.max(4, region.brushSize ?? 32);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(
      points[0].x - offsetX,
      points[0].y - offsetY,
      diameter / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.lineWidth = diameter;
  ctx.moveTo(points[0].x - offsetX, points[0].y - offsetY);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x - offsetX, points[i].y - offsetY);
  }
  ctx.stroke();
}

function applyFeatherToMask(
  maskCanvas: AnyCanvas,
  feather: number
): void {
  const f = Math.round(feather);
  if (f <= 0) return;
  const width = (maskCanvas as { width: number }).width;
  const height = (maskCanvas as { height: number }).height;
  const ctx = getContext(maskCanvas);
  const img = ctx.getImageData(0, 0, width, height);
  const blurred = applyBoxBlurToRgba(img.data, width, height, f);
  img.data.set(blurred);
  ctx.putImageData(img, 0, 0);
}

function extractAlphaChannel(data: Uint8ClampedArray): Uint8ClampedArray {
  const alpha = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3];
  }
  return alpha;
}

/**
 * Applies blur options directly onto `canvas` in place.
 *
 * Works in both main-thread DOM canvases and OffscreenCanvas Web Workers.
 */
export function applyBlurToCanvas(
  canvas: AnyCanvas,
  options: BlurOptions
): void {
  const width = (canvas as { width: number }).width;
  const height = (canvas as { height: number }).height;
  if (width <= 0 || height <= 0) return;

  const ctx = getContext(canvas);

  if (options.mode === "full") {
    const img = ctx.getImageData(0, 0, width, height);
    const processed = applyStyleToRgba(img.data, width, height, options.full);
    img.data.set(processed);
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (options.regions.length === 0) return;

  if (options.invert) {
    // Keep the original pixels inside the regions, blur everything outside.
    const originalImg = ctx.getImageData(0, 0, width, height);
    const blurred = applyStyleToRgba(originalImg.data, width, height, options.full);

    const combinedMask = new Uint8ClampedArray(width * height);
    const maskCanvas = createScratchCanvas(width, height);
    const maskCtx = getContext(maskCanvas);

    for (const region of options.regions) {
      maskCtx.clearRect(0, 0, width, height);
      drawRegionMask(maskCtx, region, 0, 0);
      if (region.feather > 0) {
        applyFeatherToMask(maskCanvas, region.feather);
      }
      const regionMaskData = maskCtx.getImageData(0, 0, width, height).data;
      for (let i = 0; i < combinedMask.length; i++) {
        const a = regionMaskData[i * 4 + 3];
        if (a > combinedMask[i]) combinedMask[i] = a;
      }
    }

    const blended = blendMaskedRgba(originalImg.data, blurred, combinedMask, true);
    originalImg.data.set(blended);
    ctx.putImageData(originalImg, 0, 0);
    return;
  }

  const sourceDims: Dimensions = { width, height };

  for (const region of options.regions) {
    const bounds =
      region.shape === "brush"
        ? brushStrokeBounds(
            region.points ?? [],
            region.brushSize ?? 32,
            sourceDims
          )
        : clampBlurRect(region, sourceDims, 1);

    if (!bounds || bounds.width <= 0 || bounds.height <= 0) continue;

    const effectiveFeather = region.style === "solid" ? 0 : region.feather;
    // Pad the sample box by the blur radius + feather so edge pixels blend naturally.
    const pad =
      region.style === "mosaic" || region.style === "solid"
        ? Math.ceil(effectiveFeather)
        : Math.ceil(
            Math.max(1, Math.round(region.radius)) + effectiveFeather
          );

    const sx = Math.max(0, bounds.x - pad);
    const sy = Math.max(0, bounds.y - pad);
    const ex = Math.min(width, bounds.x + bounds.width + pad);
    const ey = Math.min(height, bounds.y + bounds.height + pad);
    const sw = ex - sx;
    const sh = ey - sy;
    if (sw <= 0 || sh <= 0) continue;

    const patchImg = ctx.getImageData(sx, sy, sw, sh);
    const processed = applyStyleToRgba(patchImg.data, sw, sh, {
      style: region.style,
      radius: region.radius,
      glare: region.glare,
      color: region.color,
    });

    const maskCanvas = createScratchCanvas(sw, sh);
    const maskCtx = getContext(maskCanvas);
    drawRegionMask(maskCtx, region, sx, sy);
    if (effectiveFeather > 0) {
      applyFeatherToMask(maskCanvas, effectiveFeather);
    }
    const maskAlpha = extractAlphaChannel(maskCtx.getImageData(0, 0, sw, sh).data);
    const blended = blendMaskedRgba(patchImg.data, processed, maskAlpha, false);
    patchImg.data.set(blended);
    ctx.putImageData(patchImg, sx, sy);
  }
}
