import test from "node:test";
import assert from "node:assert/strict";
import {
  applyBoxBlurToRgba,
  applyFrostedGlareToRgba,
  applyGaussianBlurToRgba,
  applyMosaicToRgba,
  applySolidRedactToRgba,
  applyStyleToRgba,
  blendMaskedRgba,
  BLUR_RADIUS_LIMITS,
  brushStrokeBounds,
  clampBlurRadius,
  clampBlurRect,
  clampGlare,
  computeMosaicGrid,
  gaussianBoxRadii,
  parseHexColor,
} from "../lib/image-tools/blur";
import { buildOutputName } from "../lib/image-tools/plan";
import { requireTool } from "../lib/seo/tools";

function makeCheckerRgba(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const white = (x + y) % 2 === 0;
      data[idx] = white ? 255 : 0;
      data[idx + 1] = white ? 255 : 0;
      data[idx + 2] = white ? 255 : 0;
      data[idx + 3] = 255;
    }
  }
  return data;
}

function makeSolidRgba(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
  a = 255
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  }
  return data;
}

test("clampBlurRadius enforces per-style bounds and handles non-finite inputs", () => {
  assert.equal(clampBlurRadius("gaussian", 0), BLUR_RADIUS_LIMITS.gaussian.min);
  assert.equal(clampBlurRadius("gaussian", 999), BLUR_RADIUS_LIMITS.gaussian.max);
  assert.equal(clampBlurRadius("gaussian", Number.NaN), BLUR_RADIUS_LIMITS.gaussian.default);
  assert.equal(clampBlurRadius("mosaic", 15.6), 16);
  assert.equal(clampBlurRadius("solid", 50), 1);
});

test("clampGlare bounds values to 0-100", () => {
  assert.equal(clampGlare(-10), 0);
  assert.equal(clampGlare(150), 100);
  assert.equal(clampGlare(Number.NaN), 35);
  assert.equal(clampGlare(42.4), 42);
});

test("parseHexColor parses 3-digit, 6-digit, and invalid hex strings", () => {
  assert.deepEqual(parseHexColor("#fff"), [255, 255, 255]);
  assert.deepEqual(parseHexColor("#0f172a"), [15, 23, 42]);
  assert.deepEqual(parseHexColor("dc2626"), [220, 38, 38]);
  assert.deepEqual(parseHexColor("not-a-color"), [15, 23, 42]);
});

test("clampBlurRect keeps regions inside source bounds with minimum size", () => {
  const source = { width: 800, height: 600 };
  assert.deepEqual(
    clampBlurRect({ x: -20, y: 580, width: 100, height: 80 }, source),
    { x: 0, y: 520, width: 100, height: 80 }
  );
  assert.deepEqual(
    clampBlurRect({ x: 100, y: 100, width: 2, height: 4 }, source),
    { x: 100, y: 100, width: 12, height: 12 }
  );
});

test("brushStrokeBounds wraps stroke points by brush radius and clamps to source", () => {
  assert.equal(brushStrokeBounds([], 20, { width: 400, height: 300 }), null);
  assert.deepEqual(
    brushStrokeBounds(
      [
        { x: 5, y: 50 },
        { x: 100, y: 120 },
      ],
      20,
      { width: 400, height: 300 }
    ),
    { x: 0, y: 40, width: 110, height: 90 }
  );
});

test("computeMosaicGrid covers partial trailing blocks", () => {
  assert.deepEqual(computeMosaicGrid(0, 100, 10), { columns: 0, rows: 0 });
  assert.deepEqual(computeMosaicGrid(25, 31, 10), { columns: 3, rows: 4 });
});

test("gaussianBoxRadii returns three positive integer radii", () => {
  const radii = gaussianBoxRadii(16);
  assert.equal(radii.length, 3);
  for (const r of radii) {
    assert.ok(Number.isInteger(r) && r >= 1);
  }
});

test("applyBoxBlurToRgba and applyGaussianBlurToRgba preserve uniform colours without edge darkening", () => {
  const solid = makeSolidRgba(16, 16, 40, 120, 200, 255);
  const boxed = applyBoxBlurToRgba(solid, 16, 16, 4);
  const gauss = applyGaussianBlurToRgba(solid, 16, 16, 8);

  for (let i = 0; i < solid.length; i += 4) {
    assert.equal(boxed[i], 40);
    assert.equal(boxed[i + 1], 120);
    assert.equal(boxed[i + 2], 200);
    assert.equal(boxed[i + 3], 255);

    assert.equal(gauss[i], 40);
    assert.equal(gauss[i + 1], 120);
    assert.equal(gauss[i + 2], 200);
    assert.equal(gauss[i + 3], 255);
  }
});

test("applyGaussianBlurToRgba softens high-contrast checkerboard pixels", () => {
  const checker = makeCheckerRgba(24, 24);
  const blurred = applyGaussianBlurToRgba(checker, 24, 24, 6);
  const centerIdx = (12 * 24 + 12) * 4;
  // A blurred 0/255 checkerboard averages near mid-grey.
  assert.ok(blurred[centerIdx] > 90 && blurred[centerIdx] < 165);
});

test("applyMosaicToRgba averages blocks uniformly", () => {
  const checker = makeCheckerRgba(8, 8);
  const mosaic = applyMosaicToRgba(checker, 8, 8, 4);
  // Every pixel in the top-left 4x4 block should have the exact same averaged value (~128).
  const first = mosaic[0];
  assert.ok(first >= 127 && first <= 128);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      assert.equal(mosaic[(y * 8 + x) * 4], first);
    }
  }
});

test("applyFrostedGlareToRgba lifts brightness above pure Gaussian blur", () => {
  const dark = makeSolidRgba(16, 16, 30, 40, 50, 255);
  const frosted = applyFrostedGlareToRgba(dark, 16, 16, 8, 60);
  const idx = (6 * 16 + 6) * 4;
  assert.ok(frosted[idx] > 30);
  assert.ok(frosted[idx + 1] > 40);
  assert.ok(frosted[idx + 2] > 50);
});

test("applySolidRedactToRgba fills opaque pixels with target colour and keeps transparency", () => {
  const data = new Uint8ClampedArray([
    100, 100, 100, 255,
    100, 100, 100, 0,
  ]);
  const out = applySolidRedactToRgba(data, 2, 1, "#dc2626");
  assert.deepEqual(Array.from(out.slice(0, 4)), [220, 38, 38, 255]);
  assert.equal(out[7], 0);
});

test("applyStyleToRgba dispatches all five blur styles", () => {
  const checker = makeCheckerRgba(12, 12);
  for (const style of ["gaussian", "mosaic", "box", "frosted", "solid"] as const) {
    const out = applyStyleToRgba(checker, 12, 12, {
      style,
      radius: 6,
      glare: 40,
      color: "#000000",
    });
    assert.equal(out.length, checker.length);
  }
});

test("blendMaskedRgba replaces masked pixels without double-compositing alpha", () => {
  const base = new Uint8ClampedArray([10, 20, 30, 128, 40, 50, 60, 128]);
  const effect = new Uint8ClampedArray([200, 100, 50, 128, 200, 100, 50, 128]);
  const mask = new Uint8ClampedArray([255, 0]);

  const normal = blendMaskedRgba(base, effect, mask, false);
  assert.deepEqual(Array.from(normal), [200, 100, 50, 128, 40, 50, 60, 128]);

  const inverted = blendMaskedRgba(base, effect, mask, true);
  assert.deepEqual(Array.from(inverted), [10, 20, 30, 128, 200, 100, 50, 128]);
});

test("applyStyleToRgba honours scaled 1px mosaic preview radius without clamping to UI min", () => {
  const checker = makeCheckerRgba(4, 4);
  const out = applyStyleToRgba(checker, 4, 4, {
    style: "mosaic",
    radius: 1,
    glare: 0,
    color: "#000000",
  });
  // A 1px mosaic block preserves every pixel instead of collapsing a 4x4 block.
  assert.deepEqual(Array.from(out), Array.from(checker));
});

test("blur tool is registered in SEO tools and output naming", () => {
  const tool = requireTool("/blur-image");
  assert.equal(tool.engine, "blur");
  assert.equal(tool.primary, true);
  assert.equal(buildOutputName("blur", "secret.png", "png"), "secret-blurred.png");
  assert.equal(buildOutputName("blur", "secret.png", "webp"), "secret.webp");
});
