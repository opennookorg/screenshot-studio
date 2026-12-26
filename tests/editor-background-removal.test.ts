import test from "node:test";
import assert from "node:assert/strict";
import {
  blobToDataUrl,
  formatBackendBadge,
  nextCutoutName,
  resolveBackgroundRemovalTarget,
} from "../lib/background-removal/editor-helpers";
import { useImageStore } from "../lib/store";

test("resolveBackgroundRemovalTarget prefers selected overlay over main image", () => {
  const target = resolveBackgroundRemovalTarget({
    uploadedImageUrl: "data:image/png;base64,MAIN",
    imageName: "shot.png",
    selectedOverlayId: "ov-2",
    imageOverlays: [
      { id: "ov-1", src: "data:image/png;base64,ONE" },
      { id: "ov-2", src: "data:image/png;base64,TWO" },
    ],
  });

  assert.deepEqual(target, {
    kind: "overlay",
    id: "ov-2",
    src: "data:image/png;base64,TWO",
    name: "overlay.png",
  });
});

test("resolveBackgroundRemovalTarget falls back to main image when overlay selection is stale or empty", () => {
  const target = resolveBackgroundRemovalTarget({
    uploadedImageUrl: "data:image/png;base64,MAIN",
    imageName: "photo.jpg",
    selectedOverlayId: "deleted-overlay",
    imageOverlays: [],
  });

  assert.deepEqual(target, {
    kind: "main",
    src: "data:image/png;base64,MAIN",
    name: "photo.jpg",
  });

  assert.equal(
    resolveBackgroundRemovalTarget({
      uploadedImageUrl: null,
      imageName: null,
      selectedOverlayId: null,
      imageOverlays: [],
    }),
    null
  );
});

test("formatBackendBadge reports WebGPU, WebAssembly, and Unsupported cleanly", () => {
  assert.equal(formatBackendBadge({ supported: true, gpu: true }), "WebGPU");
  assert.equal(formatBackendBadge({ supported: true, gpu: false }), "WebAssembly");
  assert.equal(formatBackendBadge({ supported: false, gpu: false }), "Unsupported");
  assert.equal(formatBackendBadge({ supported: false, gpu: true }), "Unsupported");
});

test("nextCutoutName produces a -transparent.png filename", () => {
  assert.equal(nextCutoutName("product.jpg"), "product-transparent.png");
  assert.equal(nextCutoutName(null), "image-transparent.png");
  assert.equal(nextCutoutName("   "), "image-transparent.png");
});

test("blobToDataUrl encodes a PNG blob as a durable data URL", async () => {
  const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const blob = new Blob([bytes], { type: "image/png" });
  const dataUrl = await blobToDataUrl(blob);
  assert.equal(dataUrl, "data:image/png;base64,iVBORw0KGgo=");
});

test("replacing the editor image with a cutout preserves effects and supports undo", () => {
  const originalUrl = "data:image/png;base64,ORIGINAL";
  const cutoutUrl = "data:image/png;base64,CUTOUT";

  useImageStore.getState().setUploadedImageUrl(originalUrl, "portrait.jpg");
  useImageStore.getState().setImageFilter("contrast", 130);
  useImageStore.temporal.getState().clear();

  useImageStore.getState().setUploadedImageUrl(cutoutUrl, nextCutoutName("portrait.jpg"));

  const after = useImageStore.getState();
  assert.equal(after.uploadedImageUrl, cutoutUrl);
  assert.equal(after.imageName, "portrait-transparent.png");
  assert.equal(after.imageFilters.contrast, 130);

  useImageStore.temporal.getState().undo();
  const undone = useImageStore.getState();
  assert.equal(undone.uploadedImageUrl, originalUrl);
  assert.equal(undone.imageName, "portrait.jpg");
  assert.equal(undone.imageFilters.contrast, 130);
});
