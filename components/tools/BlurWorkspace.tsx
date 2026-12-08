"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Add01Icon,
  BlurIcon,
  BrushIcon,
  CircleIcon,
  Copy01Icon,
  Delete02Icon,
  Download04Icon,
  Image02Icon,
  Loading03Icon,
  Redo02Icon,
  SquareIcon,
  Undo02Icon,
  ViewIcon,
} from "hugeicons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  appendPathPoint,
  applyBlurToCanvas,
  BLUR_RADIUS_LIMITS,
  buildOutputName,
  clampBlurRadius,
  clampBlurRect,
  clampPoint,
  DEFAULT_FULL_BLUR,
  DEFAULT_REENCODE_QUALITY,
  DEFAULT_TOOL_SETTINGS,
  detectEncodeSupport,
  downloadBlob,
  FORMAT_LABELS,
  formatBytes,
  formatFromMime,
  imageToolsWorker,
  MIN_BLUR_REGION_SIZE,
  readImageSize,
  resolveOutputFormat,
  type BlurMode,
  type BlurOptions,
  type BlurRegion,
  type BlurShape,
  type BlurStyle,
  type Dimensions,
  type FullBlurConfig,
  type OutputFormatChoice,
  type Point,
  type ProcessResult,
  type RasterFormat,
} from "@/lib/image-tools";
import type { ToolDefinition } from "@/lib/seo/tools";
import { ToolDropzone } from "./ToolDropzone";
import { OptionGroup, ToggleRow } from "./ToolOptions";
import { CARD_CLASS } from "./ui";

const MAX_PREVIEW_EDGE = 1200;
const PATH_POINT_SPACING = 3;
const DEFAULT_BRUSH_SIZE = 44;

const STYLE_OPTIONS: { id: BlurStyle; label: string; hint: string }[] = [
  { id: "gaussian", label: "Gaussian", hint: "Smooth, natural softening" },
  { id: "mosaic", label: "Mosaic", hint: "Crisp square pixel blocks" },
  { id: "box", label: "Box", hint: "Uniform flat blur" },
  { id: "frosted", label: "Frosted", hint: "Blur with soft glass glare" },
  { id: "solid", label: "Solid", hint: "Opaque redaction block" },
];

const MODE_OPTIONS: { id: BlurMode; label: string }[] = [
  { id: "regions", label: "Select areas" },
  { id: "full", label: "Whole image" },
];

const SHAPE_OPTIONS: { id: BlurShape; label: string; icon: React.ReactNode }[] = [
  { id: "rectangle", label: "Rect", icon: <SquareIcon size={14} /> },
  { id: "ellipse", label: "Oval", icon: <CircleIcon size={14} /> },
  { id: "brush", label: "Brush", icon: <BrushIcon size={14} /> },
];

const SOLID_SWATCHES = ["#0f172a", "#000000", "#ffffff", "#334155", "#dc2626"];

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const HANDLE_POSITIONS: Record<Handle, string> = {
  nw: "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize",
  n: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize",
  ne: "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize",
  e: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize",
  se: "right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize",
  s: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-ns-resize",
  sw: "left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize",
  w: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize",
};

interface RegionDrag {
  kind: "move" | "resize";
  handle?: Handle;
  regionId: string;
  pointerId: number;
  startX: number;
  startY: number;
  startRect: { x: number; y: number; width: number; height: number };
}

interface DrawDraft {
  pointerId: number;
  shape: BlurShape;
  start: Point;
  current: Point;
  points: Point[];
  brushSize: number;
}

interface ActiveDefaults {
  style: BlurStyle;
  radius: number;
  cornerRadius: number;
  feather: number;
  glare: number;
  color: string;
  brushSize: number;
}

const INITIAL_DEFAULTS: ActiveDefaults = {
  style: "gaussian",
  radius: BLUR_RADIUS_LIMITS.gaussian.default,
  cornerRadius: 8,
  feather: 0,
  glare: 35,
  color: "#0f172a",
  brushSize: DEFAULT_BRUSH_SIZE,
};

function makeRegionId(): string {
  return `blur_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function resizeRegionRect(
  rect: { x: number; y: number; width: number; height: number },
  handle: Handle,
  dx: number,
  dy: number,
  source: Dimensions
) {
  let { x, y, width, height } = rect;
  if (handle.includes("w")) {
    const nextX = Math.min(x + dx, x + width - MIN_BLUR_REGION_SIZE);
    width += x - nextX;
    x = nextX;
  }
  if (handle.includes("e")) {
    width = Math.max(MIN_BLUR_REGION_SIZE, width + dx);
  }
  if (handle.includes("n")) {
    const nextY = Math.min(y + dy, y + height - MIN_BLUR_REGION_SIZE);
    height += y - nextY;
    y = nextY;
  }
  if (handle.includes("s")) {
    height = Math.max(MIN_BLUR_REGION_SIZE, height + dy);
  }
  return clampBlurRect({ x, y, width, height }, source);
}

/** Scales BlurOptions from source pixel coordinates to the capped preview canvas. */
function scaleBlurOptions(options: BlurOptions, factor: number): BlurOptions {
  if (factor >= 0.999) return options;
  return {
    mode: options.mode,
    invert: options.invert,
    full: {
      ...options.full,
      radius: Math.max(1, Math.round(options.full.radius * factor)),
    },
    regions: options.regions.map((region) => ({
      ...region,
      x: Math.round(region.x * factor),
      y: Math.round(region.y * factor),
      width: Math.max(1, Math.round(region.width * factor)),
      height: Math.max(1, Math.round(region.height * factor)),
      radius: Math.max(1, Math.round(region.radius * factor)),
      cornerRadius: Math.round(region.cornerRadius * factor),
      feather: Math.round(region.feather * factor),
      brushSize: region.brushSize
        ? Math.max(2, Math.round(region.brushSize * factor))
        : undefined,
      points: region.points?.map((pt) => ({
        x: pt.x * factor,
        y: pt.y * factor,
      })),
    })),
  };
}

interface BlurWorkspaceProps {
  tool: ToolDefinition;
}

export function BlurWorkspace({ tool }: BlurWorkspaceProps) {
  const [file, setFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [sourceImage, setSourceImage] = React.useState<HTMLImageElement | null>(null);
  const [source, setSource] = React.useState<Dimensions | null>(null);

  const [mode, setMode] = React.useState<BlurMode>("regions");
  const [shapeTool, setShapeTool] = React.useState<BlurShape>("rectangle");
  const [invert, setInvert] = React.useState(false);
  const [fullConfig, setFullConfig] = React.useState<FullBlurConfig>(DEFAULT_FULL_BLUR);
  const [defaults, setDefaults] = React.useState<ActiveDefaults>(INITIAL_DEFAULTS);

  const [regions, setRegions] = React.useState<BlurRegion[]>([]);
  const [past, setPast] = React.useState<BlurRegion[][]>([]);
  const [future, setFuture] = React.useState<BlurRegion[][]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const [draft, setDraft] = React.useState<DrawDraft | null>(null);
  const [comparing, setComparing] = React.useState(false);
  const [format, setFormat] = React.useState<OutputFormatChoice>("auto");
  const [encodable, setEncodable] = React.useState<RasterFormat[]>(["png", "jpeg"]);
  const [isRunning, setIsRunning] = React.useState(false);
  const [exportOutput, setExportOutput] = React.useState<{
    result: ProcessResult;
    filename: string;
  } | null>(null);

  const frameRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const dragRef = React.useRef<RegionDrag | null>(null);
  const dragSnapshotRef = React.useRef<BlurRegion[] | null>(null);
  const dragMovedRef = React.useRef(false);
  const draftRef = React.useRef<DrawDraft | null>(null);
  const exportRequestIdRef = React.useRef(0);
  const [displayWidth, setDisplayWidth] = React.useState(0);

  const invalidateResult = React.useCallback(() => {
    exportRequestIdRef.current += 1;
    setExportOutput(null);
  }, []);

  const scale = source && displayWidth ? displayWidth / source.width : 1;

  const selectedRegion = React.useMemo(
    () => regions.find((r) => r.id === selectedId) ?? null,
    [regions, selectedId]
  );

  React.useEffect(() => {
    let active = true;
    detectEncodeSupport().then((supported) => {
      if (!active) return;
      const order: RasterFormat[] = ["png", "jpeg", "webp", "avif"];
      setEncodable(order.filter((item) => supported.has(item)));
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  React.useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      setDisplayWidth(entry.contentRect.width);
    });
    observer.observe(frame);
    setDisplayWidth(frame.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, [previewUrl]);

  const commitRegions = React.useCallback(
    (next: BlurRegion[], snapshot?: BlurRegion[]) => {
      setPast((prev) => [...prev.slice(-29), snapshot ?? regions]);
      setFuture([]);
      setRegions(next);
      invalidateResult();
    },
    [invalidateResult, regions]
  );

  const undo = React.useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [regions, ...prev.slice(0, 29)]);
    setRegions(previous);
    if (selectedId && !previous.some((r) => r.id === selectedId)) {
      setSelectedId(previous[previous.length - 1]?.id ?? null);
    }
    invalidateResult();
  }, [invalidateResult, past, regions, selectedId]);

  const redo = React.useCallback(() => {
    if (future.length === 0) return;
    const [next, ...rest] = future;
    setFuture(rest);
    setPast((prev) => [...prev.slice(-29), regions]);
    setRegions(next);
    invalidateResult();
  }, [future, invalidateResult, regions]);

  const deleteRegion = React.useCallback(
    (id: string) => {
      const next = regions.filter((r) => r.id !== id);
      commitRegions(next);
      if (selectedId === id) {
        setSelectedId(next[next.length - 1]?.id ?? null);
      }
    },
    [commitRegions, regions, selectedId]
  );

  React.useEffect(() => {
    if (!file) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "BUTTON" ||
          target.getAttribute("role") === "slider" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "Escape" && selectedId) {
        setSelectedId(null);
        return;
      }
      if (mode !== "regions") return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (
        (event.key === "Delete" || event.key === "Backspace") &&
        selectedId
      ) {
        event.preventDefault();
        deleteRegion(selectedId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteRegion, file, mode, redo, selectedId, undo]);

  const brushDraft = draft && draft.shape === "brush" && draft.points.length > 0 ? draft : null;

  const blurOptions = React.useMemo<BlurOptions>(() => {
    const activeRegions = brushDraft
      ? [
          ...regions,
          {
            id: "__draft__",
            shape: "brush" as const,
            style: defaults.style,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            points: brushDraft.points,
            brushSize: brushDraft.brushSize,
            radius: defaults.radius,
            cornerRadius: 0,
            feather: defaults.feather,
            glare: defaults.glare,
            color: defaults.color,
          },
        ]
      : regions;

    return {
      mode,
      regions: activeRegions,
      invert,
      full: fullConfig,
    };
  }, [brushDraft, defaults, fullConfig, invert, mode, regions]);

  // Render the live preview canvas whenever the image, regions, or settings change.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImage || !source) return;

    const longest = Math.max(source.width, source.height);
    const previewFactor = longest > MAX_PREVIEW_EDGE ? MAX_PREVIEW_EDGE / longest : 1;
    const pw = Math.max(1, Math.round(source.width * previewFactor));
    const ph = Math.max(1, Math.round(source.height * previewFactor));

    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, pw, ph);
    ctx.drawImage(sourceImage, 0, 0, pw, ph);

    if (!comparing) {
      applyBlurToCanvas(canvas, scaleBlurOptions(blurOptions, previewFactor));
    }
  }, [blurOptions, comparing, source, sourceImage]);

  const handleFiles = React.useCallback(async (files: File[]) => {
    const next = files[0];
    if (!next) return;

    let url: string | null = null;
    try {
      const size = await readImageSize(next);
      url = URL.createObjectURL(next);
      const img = new window.Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load failed"));
        img.src = url!;
      });

      const loadedUrl = url;
      url = null;
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return loadedUrl;
      });
      setFile(next);
      setSource(size);
      setSourceImage(img);
      setMode("regions");
      setInvert(false);
      setRegions([]);
      setPast([]);
      setFuture([]);
      setSelectedId(null);
      invalidateResult();
    } catch {
      if (url) URL.revokeObjectURL(url);
      toast.error("Could not read that image", {
        description: "Try a PNG, JPG, WebP, or AVIF file.",
      });
    }
  }, [invalidateResult]);

  const toSourcePoint = (event: React.PointerEvent): Point | null => {
    const frame = frameRef.current;
    if (!frame || !source) return null;
    const bounds = frame.getBoundingClientRect();
    return clampPoint(
      {
        x: (event.clientX - bounds.left) / scale,
        y: (event.clientY - bounds.top) / scale,
      },
      source
    );
  };

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "regions" || event.button !== 0 || !source) return;
    if (draftRef.current || dragRef.current) return;
    const point = toSourcePoint(event);
    if (!point) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const nextDraft: DrawDraft = {
      pointerId: event.pointerId,
      shape: shapeTool,
      start: point,
      current: point,
      points: [point],
      brushSize: defaults.brushSize / scale,
    };
    draftRef.current = nextDraft;
    setDraft(nextDraft);
  };

  const beginRegionDrag =
    (region: BlurRegion, kind: "move" | "resize", handle?: Handle) =>
    (event: React.PointerEvent) => {
      if (mode !== "regions" || event.button !== 0 || shapeTool === "brush") return;
      if (draftRef.current || dragRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      (event.target as Element).setPointerCapture(event.pointerId);
      setSelectedId(region.id);
      dragSnapshotRef.current = regions;
      dragMovedRef.current = false;
      dragRef.current = {
        kind,
        handle,
        regionId: region.id,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startRect: {
          x: region.x,
          y: region.y,
          width: region.width,
          height: region.height,
        },
      };
    };

  const handlePointerMove = (event: React.PointerEvent) => {
    const activeDraft = draftRef.current;
    if (activeDraft && activeDraft.pointerId === event.pointerId) {
      const point = toSourcePoint(event);
      if (!point) return;
      if (activeDraft.shape === "brush") {
        const points = appendPathPoint(
          activeDraft.points,
          point,
          PATH_POINT_SPACING / scale
        );
        if (points !== activeDraft.points) {
          draftRef.current = { ...activeDraft, current: point, points };
          setDraft(draftRef.current);
        }
      } else {
        draftRef.current = { ...activeDraft, current: point };
        setDraft(draftRef.current);
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag || !source || drag.pointerId !== event.pointerId) return;

    const dx = (event.clientX - drag.startX) / scale;
    const dy = (event.clientY - drag.startY) / scale;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    if (!dragMovedRef.current) {
      dragMovedRef.current = true;
      invalidateResult();
    }

    setRegions((current) =>
      current.map((region) => {
        if (region.id !== drag.regionId) return region;
        const nextRect =
          drag.kind === "move"
            ? clampBlurRect(
                {
                  ...drag.startRect,
                  x: drag.startRect.x + dx,
                  y: drag.startRect.y + dy,
                },
                source
              )
            : resizeRegionRect(
                drag.startRect,
                drag.handle!,
                dx,
                dy,
                source
              );
        return { ...region, ...nextRect };
      })
    );
  };

  const handlePointerEnd = (event: React.PointerEvent) => {
    const finishedDraft = draftRef.current;
    if (finishedDraft && finishedDraft.pointerId === event.pointerId) {
      draftRef.current = null;
      setDraft(null);

      if (event.type === "pointerup" && source) {
        const endPoint = toSourcePoint(event) ?? finishedDraft.current;
        if (finishedDraft.shape === "brush") {
          const finalPoints = appendPathPoint(
            finishedDraft.points,
            endPoint,
            0.5
          );
          const id = makeRegionId();
          const newRegion: BlurRegion = {
            id,
            shape: "brush",
            style: defaults.style,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            points: finalPoints,
            brushSize: finishedDraft.brushSize,
            radius: defaults.radius,
            cornerRadius: 0,
            feather: defaults.feather,
            glare: defaults.glare,
            color: defaults.color,
          };
          commitRegions([...regions, newRegion]);
          setSelectedId(id);
        } else {
          const x = Math.min(finishedDraft.start.x, endPoint.x);
          const y = Math.min(finishedDraft.start.y, endPoint.y);
          const width = Math.abs(endPoint.x - finishedDraft.start.x);
          const height = Math.abs(endPoint.y - finishedDraft.start.y);
          if (width >= MIN_BLUR_REGION_SIZE && height >= MIN_BLUR_REGION_SIZE) {
            const rect = clampBlurRect({ x, y, width, height }, source);
            const id = makeRegionId();
            const newRegion: BlurRegion = {
              id,
              shape: finishedDraft.shape,
              style: defaults.style,
              ...rect,
              radius: defaults.radius,
              cornerRadius:
                finishedDraft.shape === "rectangle" ? defaults.cornerRadius : 0,
              feather: defaults.feather,
              glare: defaults.glare,
              color: defaults.color,
            };
            commitRegions([...regions, newRegion]);
            setSelectedId(id);
          } else {
            // Clicking empty canvas without dragging deselects the active region.
            setSelectedId(null);
          }
        }
      }
    }

    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      const snapshot = dragSnapshotRef.current;
      const didMove = dragMovedRef.current;
      dragSnapshotRef.current = null;
      dragMovedRef.current = false;
      if (snapshot && didMove) {
        setPast((prev) => [...prev.slice(-29), snapshot]);
        setFuture([]);
      }
    }
  };

  const addCenteredRegion = () => {
    if (!source) return;
    const width = Math.max(MIN_BLUR_REGION_SIZE, Math.round(source.width * 0.32));
    const height = Math.max(MIN_BLUR_REGION_SIZE, Math.round(source.height * 0.18));
    const rect = clampBlurRect(
      {
        x: Math.round((source.width - width) / 2),
        y: Math.round((source.height - height) / 2),
        width,
        height,
      },
      source
    );
    const id = makeRegionId();
    const shape: BlurShape = shapeTool === "brush" ? "rectangle" : shapeTool;
    const newRegion: BlurRegion = {
      id,
      shape,
      style: defaults.style,
      ...rect,
      radius: defaults.radius,
      cornerRadius: shape === "rectangle" ? defaults.cornerRadius : 0,
      feather: defaults.feather,
      glare: defaults.glare,
      color: defaults.color,
    };
    commitRegions([...regions, newRegion]);
    setSelectedId(id);
  };

  const duplicateSelected = () => {
    if (!selectedRegion || !source || selectedRegion.shape === "brush") return;
    const offset = Math.max(12, Math.round(Math.min(source.width, source.height) * 0.03));
    const rect = clampBlurRect(
      {
        x: selectedRegion.x + offset,
        y: selectedRegion.y + offset,
        width: selectedRegion.width,
        height: selectedRegion.height,
      },
      source
    );
    const id = makeRegionId();
    const copy: BlurRegion = { ...selectedRegion, id, ...rect };
    commitRegions([...regions, copy]);
    setSelectedId(id);
  };

  // Controls edit either fullConfig (whole-image / inverted background) or the selected region + defaults.
  const editingFull = mode === "full" || invert;
  const activeStyle = editingFull
    ? fullConfig.style
    : selectedRegion?.style ?? defaults.style;
  const activeRadius = editingFull
    ? fullConfig.radius
    : selectedRegion?.radius ?? defaults.radius;
  const activeGlare = editingFull
    ? fullConfig.glare
    : selectedRegion?.glare ?? defaults.glare;
  const activeColor = editingFull
    ? fullConfig.color
    : selectedRegion?.color ?? defaults.color;
  const activeCornerRadius = selectedRegion?.cornerRadius ?? defaults.cornerRadius;
  const activeFeather = selectedRegion?.feather ?? defaults.feather;

  const updateStyle = (style: BlurStyle) => {
    const nextRadius = clampBlurRadius(style, BLUR_RADIUS_LIMITS[style].default);
    if (editingFull) {
      setFullConfig((prev) => ({ ...prev, style, radius: nextRadius }));
      invalidateResult();
      return;
    }
    setDefaults((prev) => ({ ...prev, style, radius: nextRadius }));
    if (selectedId) {
      commitRegions(
        regions.map((r) =>
          r.id === selectedId ? { ...r, style, radius: nextRadius } : r
        )
      );
    }
  };

  const updateActiveField = (
    updates: Partial<
      Pick<BlurRegion, "radius" | "glare" | "color" | "cornerRadius" | "feather">
    >
  ) => {
    const isMaskOnly =
      updates.cornerRadius !== undefined || updates.feather !== undefined;

    if (editingFull && !isMaskOnly) {
      setFullConfig((prev) => ({
        ...prev,
        ...(updates.radius !== undefined ? { radius: updates.radius } : {}),
        ...(updates.glare !== undefined ? { glare: updates.glare } : {}),
        ...(updates.color !== undefined ? { color: updates.color } : {}),
      }));
      invalidateResult();
      return;
    }
    setDefaults((prev) => ({ ...prev, ...updates }));
    if (selectedId) {
      setRegions((current) =>
        current.map((r) => (r.id === selectedId ? { ...r, ...updates } : r))
      );
      invalidateResult();
    }
  };

  const updateSelectedGeometry = (
    field: "x" | "y" | "width" | "height",
    raw: string
  ) => {
    if (!selectedRegion || !source || selectedRegion.shape === "brush") return;
    const value = Math.max(0, Number.parseInt(raw, 10) || 0);
    const rect = clampBlurRect({ ...selectedRegion, [field]: value }, source);
    commitRegions(
      regions.map((r) => (r.id === selectedRegion.id ? { ...r, ...rect } : r))
    );
  };

  const handleApply = async () => {
    if (!file) return;
    if (mode === "regions" && regions.length === 0) {
      toast.info("Draw an area to blur first, or switch to Whole image.");
      return;
    }

    const requestId = ++exportRequestIdRef.current;
    const targetFile = file;
    const requestedFormat = resolveOutputFormat(format, targetFile.type);
    setIsRunning(true);
    try {
      const processed = await imageToolsWorker.process(targetFile, {
        crop: null,
        transform: null,
        resize: null,
        blur: {
          mode,
          regions,
          invert,
          full: fullConfig,
        },
        encode: {
          format: requestedFormat,
          quality: DEFAULT_REENCODE_QUALITY,
          background: DEFAULT_TOOL_SETTINGS.background,
        },
      });
      if (requestId !== exportRequestIdRef.current) return;
      const actualFormat = formatFromMime(processed.blob.type) ?? requestedFormat;
      setExportOutput({
        result: processed,
        filename: buildOutputName("blur", targetFile.name, actualFormat),
      });
    } catch {
      if (requestId !== exportRequestIdRef.current) return;
      toast.error("Blur failed", {
        description: "The image may be too large for this browser to process.",
      });
    } finally {
      if (requestId === exportRequestIdRef.current) {
        setIsRunning(false);
      }
    }
  };

  const handleDownload = () => {
    if (!exportOutput) return;
    downloadBlob(exportOutput.result.blob, exportOutput.filename);
  };

  const reset = () => {
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setFile(null);
    setSource(null);
    setSourceImage(null);
    setRegions([]);
    setPast([]);
    setFuture([]);
    setSelectedId(null);
    invalidateResult();
  };

  if (!file || !previewUrl || !source) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <ToolDropzone
          onFiles={handleFiles}
          multiple={false}
          sourceLabel={tool.preset?.sourceLabel}
          detail="One image at a time, blurred at full resolution."
        />
      </div>
    );
  }

  const radiusLimits = BLUR_RADIUS_LIMITS[activeStyle];
  const styleMeta = STYLE_OPTIONS.find((item) => item.id === activeStyle);
  const canApply = mode === "full" || regions.length > 0;
  const formatOptions = [
    { id: "auto", label: "Same" },
    ...encodable.map((item) => ({ id: item, label: FORMAT_LABELS[item] })),
  ];

  const draftRect =
    draft && draft.shape !== "brush"
      ? {
          x: Math.min(draft.start.x, draft.current.x),
          y: Math.min(draft.start.y, draft.current.y),
          width: Math.abs(draft.current.x - draft.start.x),
          height: Math.abs(draft.current.y - draft.start.y),
        }
      : null;

  return (
    <div className="mx-auto grid w-full max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className={cn(CARD_CLASS, "p-2")}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2 pt-1">
          <div className="flex items-center gap-1.5">
            {mode === "regions" ? (
              <>
                <div className="inline-flex items-center gap-1 rounded-lg bg-foreground/[0.04] p-0.5">
                  {SHAPE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setShapeTool(option.id)}
                      aria-pressed={shapeTool === option.id}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                        shapeTool === option.id
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {option.icon}
                      {option.label}
                    </button>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={addCenteredRegion}
                  className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Add01Icon size={14} aria-hidden="true" />
                  Add
                </Button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground">
                <Image02Icon size={14} aria-hidden="true" />
                Blurring the whole image
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {mode === "regions" ? (
              <>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={undo}
                  disabled={past.length === 0}
                  aria-label="Undo"
                  title="Undo (Ctrl+Z)"
                >
                  <Undo02Icon size={15} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={redo}
                  disabled={future.length === 0}
                  aria-label="Redo"
                  title="Redo (Ctrl+Shift+Z)"
                >
                  <Redo02Icon size={15} />
                </Button>
              </>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onPointerDown={() => setComparing(true)}
              onPointerUp={() => setComparing(false)}
              onPointerLeave={() => setComparing(false)}
              onPointerCancel={() => setComparing(false)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") setComparing(true);
              }}
              onKeyUp={() => setComparing(false)}
              disabled={!canApply}
            >
              <ViewIcon size={14} aria-hidden="true" />
              {comparing ? "Original" : "Compare"}
            </Button>
          </div>
        </div>

        <div className="flex w-full justify-center rounded-xl bg-background/70 p-4 sm:p-6">
          <div
            ref={frameRef}
            className={cn(
              "relative inline-block touch-none select-none",
              mode === "regions" && "cursor-crosshair"
            )}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
          >
            <canvas
              ref={canvasRef}
              aria-label={`Blurred preview of ${file.name}`}
              className="block h-auto max-h-[60vh] w-auto max-w-full rounded-md"
              style={{ aspectRatio: `${source.width} / ${source.height}` }}
            />

            {mode === "regions" && !comparing ? (
              <>
                {regions.map((region, index) => {
                  if (region.shape === "brush") return null;
                  const isSelected = region.id === selectedId;
                  return (
                    <div
                      key={region.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Region ${index + 1}: ${region.style} ${region.shape}`}
                      onPointerDown={beginRegionDrag(region, "move")}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(region.id);
                        }
                      }}
                      className={cn(
                        "absolute cursor-move transition-[box-shadow] duration-150",
                        shapeTool === "brush" && "pointer-events-none",
                        isSelected
                          ? "ring-2 ring-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                          : "ring-1 ring-white/60 hover:ring-white"
                      )}
                      style={{
                        left: region.x * scale,
                        top: region.y * scale,
                        width: region.width * scale,
                        height: region.height * scale,
                        borderRadius:
                          region.shape === "ellipse"
                            ? "9999px"
                            : region.cornerRadius * scale,
                      }}
                    >
                      {isSelected
                        ? (Object.keys(HANDLE_POSITIONS) as Handle[]).map(
                            (handle) => (
                              <span
                                key={handle}
                                onPointerDown={beginRegionDrag(
                                  region,
                                  "resize",
                                  handle
                                )}
                                className={cn(
                                  "absolute size-2.5 rounded-full border border-neutral-900 bg-white shadow-sm",
                                  HANDLE_POSITIONS[handle]
                                )}
                              />
                            )
                          )
                        : null}
                    </div>
                  );
                })}

                {draftRect ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border-2 border-dashed border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
                    style={{
                      left: draftRect.x * scale,
                      top: draftRect.y * scale,
                      width: draftRect.width * scale,
                      height: draftRect.height * scale,
                      borderRadius:
                        draft?.shape === "ellipse"
                          ? "9999px"
                          : defaults.cornerRadius * scale,
                    }}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-1.5 pt-2.5 text-xs text-muted-foreground">
          <span className="truncate">
            {file.name} · {source.width} × {source.height}
            {mode === "regions" && regions.length > 0
              ? ` · ${regions.length} ${regions.length === 1 ? "region" : "regions"}`
              : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            Choose another image
          </Button>
        </div>
      </div>

      <aside
        className={cn(
          CARD_CLASS,
          "flex flex-col gap-5 p-5 lg:sticky lg:top-24"
        )}
      >
        <OptionGroup
          label="Scope"
          hint={
            mode === "regions"
              ? "Drag directly on the image to blur specific parts."
              : "Applies the chosen style across the entire image."
          }
        >
          <SegmentedControl
            options={MODE_OPTIONS}
            value={mode}
            onChange={(next) => {
              setMode(next as BlurMode);
              invalidateResult();
            }}
            ariaLabel="Blur scope"
            size="sm"
          />
        </OptionGroup>

        <OptionGroup
          label={editingFull ? "Blur style" : selectedRegion ? "Selected region style" : "Blur style"}
          hint={styleMeta?.hint}
        >
          <div className="grid grid-cols-3 gap-1.5">
            {STYLE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => updateStyle(option.id)}
                aria-pressed={activeStyle === option.id}
                className={cn(
                  "rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors",
                  activeStyle === option.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background/60 text-foreground hover:bg-foreground/[0.05]"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </OptionGroup>

        {activeStyle !== "solid" ? (
          <OptionGroup
            label={activeStyle === "mosaic" ? "Block size" : "Blur radius"}
          >
            <Slider
              value={[activeRadius]}
              min={radiusLimits.min}
              max={radiusLimits.max}
              step={1}
              onValueChange={([value]) => updateActiveField({ radius: value })}
              aria-label={activeStyle === "mosaic" ? "Mosaic block size" : "Blur radius"}
              valueDisplay={`${activeRadius}px`}
            />
          </OptionGroup>
        ) : null}

        {activeStyle === "frosted" ? (
          <OptionGroup
            label="Glare & frost"
            hint="Adds a soft glass sheen over the blurred surface."
          >
            <Slider
              value={[activeGlare]}
              min={0}
              max={100}
              step={1}
              onValueChange={([value]) => updateActiveField({ glare: value })}
              aria-label="Glare and frost intensity"
              valueDisplay={`${activeGlare}%`}
            />
          </OptionGroup>
        ) : null}

        {activeStyle === "solid" ? (
          <OptionGroup label="Redaction colour">
            <div className="flex flex-wrap items-center gap-2">
              {SOLID_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => updateActiveField({ color: swatch })}
                  aria-label={`Use colour ${swatch}`}
                  className={cn(
                    "size-7 rounded-md border transition-transform hover:scale-105",
                    activeColor.toLowerCase() === swatch
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-card"
                      : "border-border"
                  )}
                  style={{ backgroundColor: swatch }}
                />
              ))}
              <Input
                value={activeColor}
                onChange={(event) =>
                  updateActiveField({ color: event.target.value })
                }
                aria-label="Custom redaction hex colour"
                className="h-8 w-24 font-mono text-xs"
              />
            </div>
          </OptionGroup>
        ) : null}

        {mode === "regions" && shapeTool === "brush" && (!selectedRegion || selectedRegion.shape === "brush") ? (
          <OptionGroup label="Brush size">
            <Slider
              value={[defaults.brushSize]}
              min={12}
              max={120}
              step={2}
              onValueChange={([value]) =>
                setDefaults((prev) => ({ ...prev, brushSize: value }))
              }
              aria-label="Brush size"
              valueDisplay={`${defaults.brushSize}px`}
            />
          </OptionGroup>
        ) : null}

        {mode === "regions" && (!selectedRegion || selectedRegion.shape === "rectangle") ? (
          <OptionGroup label="Corner radius">
            <Slider
              value={[activeCornerRadius]}
              min={0}
              max={64}
              step={1}
              onValueChange={([value]) =>
                updateActiveField({ cornerRadius: value })
              }
              aria-label="Region corner radius"
              valueDisplay={`${activeCornerRadius}px`}
            />
          </OptionGroup>
        ) : null}

        {mode === "regions" && selectedRegion && selectedRegion.shape !== "brush" ? (
          <OptionGroup label="Position & size (px)">
            <div className="grid grid-cols-2 gap-2">
              {(["x", "y", "width", "height"] as const).map((field) => (
                <div key={field} className="flex flex-col gap-1">
                  <Label
                    htmlFor={`blur-region-${field}`}
                    className="text-[11px] uppercase text-muted-foreground"
                  >
                    {field === "width" ? "W" : field === "height" ? "H" : field.toUpperCase()}
                  </Label>
                  <Input
                    id={`blur-region-${field}`}
                    type="number"
                    inputMode="numeric"
                    min={field === "width" || field === "height" ? MIN_BLUR_REGION_SIZE : 0}
                    value={selectedRegion[field]}
                    onChange={(event) =>
                      updateSelectedGeometry(field, event.target.value)
                    }
                    className="h-8 font-mono text-xs"
                  />
                </div>
              ))}
            </div>
          </OptionGroup>
        ) : null}

        {mode === "regions" && activeStyle !== "solid" ? (
          <OptionGroup
            label="Edge feather"
            hint="Softens the border between blurred and sharp pixels."
          >
            <Slider
              value={[activeFeather]}
              min={0}
              max={24}
              step={1}
              onValueChange={([value]) => updateActiveField({ feather: value })}
              aria-label="Edge feather"
              valueDisplay={`${activeFeather}px`}
            />
          </OptionGroup>
        ) : null}

        {mode === "regions" ? (
          <ToggleRow
            id="blur-invert"
            label="Blur outside selection"
            hint="Keep selected areas sharp and blur the background"
            checked={invert}
            onCheckedChange={(checked) => {
              setInvert(checked);
              invalidateResult();
            }}
          />
        ) : null}

        {mode === "regions" && regions.length > 0 ? (
          <OptionGroup label={`Regions (${regions.length})`}>
            <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pr-0.5">
              {regions.map((region, index) => {
                const isSelected = region.id === selectedId;
                return (
                  <div
                    key={region.id}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                      isSelected
                        ? "border-foreground/40 bg-foreground/[0.06] text-foreground"
                        : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(region.id)}
                      className="flex flex-1 items-center gap-2 truncate text-left"
                    >
                      <span className="font-medium text-foreground">
                        #{index + 1}
                      </span>
                      <span className="capitalize">{region.style}</span>
                      <span className="text-muted-foreground">
                        · {region.shape === "brush" ? "Brush" : `${region.width}×${region.height}`}
                      </span>
                    </button>
                    <div className="flex items-center gap-0.5">
                      {isSelected && region.shape !== "brush" ? (
                        <button
                          type="button"
                          onClick={duplicateSelected}
                          aria-label="Duplicate region"
                          title="Duplicate region"
                          className="rounded p-1 text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground"
                        >
                          <Copy01Icon size={13} />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => deleteRegion(region.id)}
                        aria-label={`Remove region ${index + 1}`}
                        className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Delete02Icon size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {regions.length > 1 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  commitRegions([]);
                  setSelectedId(null);
                }}
                className="h-7 w-full text-xs text-muted-foreground hover:text-foreground"
              >
                Clear all regions
              </Button>
            ) : null}
          </OptionGroup>
        ) : null}

        <OptionGroup label="Output format">
          <SegmentedControl
            options={formatOptions}
            value={format}
            onChange={(next) => {
              setFormat(next as OutputFormatChoice);
              invalidateResult();
            }}
            ariaLabel="Output format"
            size="sm"
          />
        </OptionGroup>

        <div className="flex flex-col gap-2 border-t border-border pt-5">
          {exportOutput ? (
            <>
              <div className="mb-1 flex items-center justify-between rounded-xl bg-foreground/[0.04] px-3.5 py-2.5 text-xs">
                <span className="text-muted-foreground">
                  {exportOutput.result.width} × {exportOutput.result.height}
                </span>
                <span className="font-medium text-foreground">
                  {formatBytes(exportOutput.result.bytes)}
                </span>
              </div>
              <Button size="lg" onClick={handleDownload} className="w-full">
                <Download04Icon size={16} aria-hidden="true" />
                Download blurred image
              </Button>
            </>
          ) : (
            <Button
              size="lg"
              onClick={() => void handleApply()}
              disabled={isRunning || !canApply}
              className="w-full"
            >
              {isRunning ? (
                <>
                  <Loading03Icon size={16} className="animate-spin" aria-hidden="true" />
                  Applying blur…
                </>
              ) : (
                <>
                  <BlurIcon size={16} aria-hidden="true" />
                  {mode === "full"
                    ? "Blur image"
                    : regions.length > 0
                      ? `Blur ${regions.length} ${regions.length === 1 ? "region" : "regions"}`
                      : "Draw a region to blur"}
                </>
              )}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
