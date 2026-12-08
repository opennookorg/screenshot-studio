/**
 * Pure helpers connecting the on-device WebGPU/WASM background remover
 * (lib/background-removal) to the main Screenshot Editor store.
 */

import { cutoutFileName } from "./mask";

export interface EditorOverlayLike {
  id: string;
  src: string;
}

export type RemovalTarget =
  | { kind: "main"; src: string; name: string }
  | { kind: "overlay"; id: string; src: string; name: string };

/**
 * Chooses which image in the editor should have its background removed:
 * the currently selected image overlay if one exists, otherwise the main image.
 */
export function resolveBackgroundRemovalTarget(input: {
  uploadedImageUrl: string | null;
  imageName: string | null;
  selectedOverlayId: string | null;
  imageOverlays: EditorOverlayLike[];
}): RemovalTarget | null {
  if (input.selectedOverlayId) {
    const overlay = input.imageOverlays.find(
      (item) => item.id === input.selectedOverlayId
    );
    if (overlay?.src) {
      return {
        kind: "overlay",
        id: overlay.id,
        src: overlay.src,
        name: "overlay.png",
      };
    }
  }

  if (input.uploadedImageUrl) {
    return {
      kind: "main",
      src: input.uploadedImageUrl,
      name: input.imageName || "image.png",
    };
  }

  return null;
}

export function nextCutoutName(sourceName: string | null | undefined): string {
  return cutoutFileName(sourceName && sourceName.trim() ? sourceName : "image.png");
}

export function formatBackendBadge(env: {
  supported: boolean;
  gpu: boolean;
}): "WebGPU" | "WebAssembly" | "Unsupported" {
  if (!env.supported) return "Unsupported";
  return env.gpu ? "WebGPU" : "WebAssembly";
}

/**
 * Reads an editor image URL (blob:, data:, or same-origin path) into a Blob
 * for the background-removal worker.
 */
export async function imageUrlToBlob(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not read image (${response.status})`);
  }
  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error("Image data is empty");
  }
  return blob;
}

/**
 * Encodes a PNG cutout Blob as a durable data URL so undo history and local
 * draft persistence remain readable across reloads.
 */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== "undefined") {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("Could not encode cutout"));
      };
      reader.onerror = () => reject(new Error("Could not encode cutout"));
      reader.readAsDataURL(blob);
    });
  }

  const buffer = Buffer.from(await blob.arrayBuffer());
  const mime = blob.type || "image/png";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}
