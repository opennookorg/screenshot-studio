"use client";

import * as React from "react";
import { toast } from "sonner";
import { Cancel01Icon, EraserIcon, Loading03Icon } from "hugeicons-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useImageStore } from "@/lib/store";
import {
  BackgroundRemovalError,
  backgroundRemover,
  type EdgeStyle,
  type RemovalProgress,
} from "@/lib/background-removal";
import {
  blobToDataUrl,
  formatBackendBadge,
  imageUrlToBlob,
  nextCutoutName,
  resolveBackgroundRemovalTarget,
} from "@/lib/background-removal/editor-helpers";

type EngineState =
  | { kind: "checking" }
  | { kind: "ready"; gpu: boolean; cached: boolean }
  | { kind: "unsupported" };

const EDGE_OPTIONS = [
  { id: "crisp", label: "Crisp" },
  { id: "soft", label: "Soft" },
];

export function RemoveBackgroundControl() {
  const uploadedImageUrl = useImageStore((s) => s.uploadedImageUrl);
  const imageName = useImageStore((s) => s.imageName);
  const selectedOverlayId = useImageStore((s) => s.selectedOverlayId);
  const imageOverlays = useImageStore((s) => s.imageOverlays);
  const setUploadedImageUrl = useImageStore((s) => s.setUploadedImageUrl);
  const updateImageOverlay = useImageStore((s) => s.updateImageOverlay);

  const [engine, setEngine] = React.useState<EngineState>({ kind: "checking" });
  const [edgeStyle, setEdgeStyle] = React.useState<EdgeStyle>("crisp");
  const [working, setWorking] = React.useState(false);
  const [progress, setProgress] = React.useState<RemovalProgress | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const runIdRef = React.useRef(0);

  const target = React.useMemo(
    () =>
      resolveBackgroundRemovalTarget({
        uploadedImageUrl,
        imageName,
        selectedOverlayId,
        imageOverlays,
      }),
    [imageName, imageOverlays, selectedOverlayId, uploadedImageUrl]
  );

  React.useEffect(() => {
    let active = true;
    backgroundRemover.detect().then(async (env) => {
      if (!active) return;
      if (!env.supported) {
        setEngine({ kind: "unsupported" });
        return;
      }
      const backend = env.gpu ? "webgpu" : "wasm";
      const cached = await backgroundRemover.hasCachedWeights(backend);
      if (!active) return;
      setEngine({ kind: "ready", gpu: env.gpu, cached });
    });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const handleCancel = () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setWorking(false);
    setProgress(null);
  };

  const handleRemove = async () => {
    if (!target || working || engine.kind !== "ready") return;

    const currentRunId = ++runIdRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setWorking(true);
    setProgress({ step: "decoding", value: 0.05, label: "Reading image" });

    try {
      const sourceBlob = await imageUrlToBlob(target.src);
      if (currentRunId !== runIdRef.current) return;

      const result = await backgroundRemover.remove(sourceBlob, {
        edgeStyle,
        signal: controller.signal,
        onProgress: (next) => {
          if (currentRunId === runIdRef.current) setProgress(next);
        },
      });
      if (currentRunId !== runIdRef.current) return;

      const dataUrl = await blobToDataUrl(result.blob);
      if (currentRunId !== runIdRef.current) return;

      if (target.kind === "overlay") {
        updateImageOverlay(target.id, { src: dataUrl });
      } else {
        setUploadedImageUrl(dataUrl, nextCutoutName(target.name));
      }

      setEngine((prev) =>
        prev.kind === "ready" ? { ...prev, cached: true } : prev
      );

      toast.success("Background removed", {
        description: `Processed locally on ${result.backend === "webgpu" ? "WebGPU" : "WebAssembly"}.`,
        action: {
          label: "Undo",
          onClick: () => {
            useImageStore.temporal.getState().undo();
          },
        },
      });
    } catch (error) {
      if (currentRunId !== runIdRef.current) return;
      if (error instanceof BackgroundRemovalError && error.code === "aborted") {
        return;
      }
      const message =
        error instanceof BackgroundRemovalError
          ? error.message
          : "Could not remove background on this device.";
      toast.error("Background removal failed", { description: message });
    } finally {
      if (currentRunId === runIdRef.current) {
        abortRef.current = null;
        setWorking(false);
        setProgress(null);
      }
    }
  };

  if (!target) return null;

  const badge =
    engine.kind === "ready"
      ? formatBackendBadge({ supported: true, gpu: engine.gpu })
      : engine.kind === "unsupported"
        ? "Unsupported"
        : "Checking";

  return (
    <div className="mb-3 rounded-lg border border-border bg-foreground/[0.02] p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">
          Remove background
        </span>
        <span className="rounded bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {badge}
        </span>
      </div>

      {engine.kind === "unsupported" ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Your browser does not support on-device WebGPU or WebAssembly workers.
        </p>
      ) : (
        <div className="mt-2 space-y-2">
          <SegmentedControl
            options={EDGE_OPTIONS}
            value={edgeStyle}
            onChange={(next) => setEdgeStyle(next as EdgeStyle)}
            ariaLabel="Cutout edge style"
            size="sm"
          />

          {working ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5 truncate">
                  <Loading03Icon size={12} className="shrink-0 animate-spin" />
                  {progress?.label ?? "Processing…"}
                </span>
                <span className="font-mono">
                  {Math.round((progress?.value ?? 0) * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full bg-foreground transition-[width] duration-200"
                  style={{ width: `${Math.max(5, Math.round((progress?.value ?? 0) * 100))}%` }}
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                className="h-7 w-full gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <Cancel01Icon size={12} />
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              disabled={engine.kind !== "ready"}
              onClick={() => void handleRemove()}
              className="h-8 w-full gap-1.5 text-xs"
            >
              <EraserIcon size={13} />
              {target.kind === "overlay"
                ? "Remove Overlay Background"
                : "Remove Background"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
