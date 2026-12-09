'use client';

import * as React from 'react';
import { useImageStore } from '@/lib/store';
import type { AnnotationToolType, BlurRegionShape, BlurRegionStyle } from '@/lib/store';
import { SectionWrapper } from './SectionWrapper';
import { cn } from '@/lib/utils';
import { ColorPickerIcon, Delete02Icon } from 'hugeicons-react';
import { Slider } from '@/components/ui/slider';
import { SegmentedControl } from '@/components/ui/segmented-control';

// ── Tool definitions ──────────────────────────────────────────────────────────

const TOOLS: { id: AnnotationToolType; label: string; svg: React.ReactNode }[] = [
  {
    id: 'arrow',
    label: 'Arrow',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M5 15L15 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M15 5L10 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 5L15 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'curved-arrow',
    label: 'Curve',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M5 14C5 14 6 6 11 6C14 6 15 8 15 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M12.5 6.5L15.5 8L13 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    ),
  },
  {
    id: 'line',
    label: 'Line',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M5 15L15 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'rectangle',
    label: 'Rect',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3.5" y="5" width="13" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'circle',
    label: 'Circle',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'blur',
    label: 'Blur',
    svg: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3.5" y="5" width="13" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 2" />
        <path d="M7.5 9h5M7 11h6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
      </svg>
    ),
  },
];

const BLUR_STYLES: { id: BlurRegionStyle; label: string }[] = [
  { id: 'mosaic', label: 'Mosaic' },
  { id: 'blur', label: 'Gaussian' },
  { id: 'frosted', label: 'Frosted' },
  { id: 'box', label: 'Box' },
  { id: 'solid', label: 'Solid' },
];

const BLUR_SHAPES: { id: BlurRegionShape; label: string }[] = [
  { id: 'rectangle', label: 'Rect' },
  { id: 'ellipse', label: 'Oval' },
];

const SOLID_REDACT_COLORS = ['#0f172a', '#000000', '#ffffff', '#334155', '#dc2626'];

const COLORS = [
  { value: '#ef4444', name: 'Red' },
  { value: '#f97316', name: 'Orange' },
  { value: '#eab308', name: 'Yellow' },
  { value: '#22c55e', name: 'Green' },
  { value: '#06b6d4', name: 'Cyan' },
  { value: '#3b82f6', name: 'Blue' },
  { value: '#8b5cf6', name: 'Purple' },
  { value: '#ec4899', name: 'Pink' },
  { value: '#f43f5e', name: 'Rose' },
  { value: '#171717', name: 'Black' },
  { value: '#6b7280', name: 'Gray' },
  { value: '#ffffff', name: 'White' },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function AnnotateSection() {
  const {
    annotations,
    activeAnnotationTool,
    setActiveAnnotationTool,
    selectedAnnotationId,
    setSelectedAnnotationId,
    clearAnnotations,
    annotationDefaults,
    setAnnotationDefaults,
    updateAnnotation,
    blurRegions,
    blurDefaults,
    setBlurDefaults,
    updateBlurRegion,
    removeBlurRegion,
    clearBlurRegions,
  } = useImageStore();

  const selectedAnnotation = selectedAnnotationId
    ? annotations.find((a) => a.id === selectedAnnotationId) ?? null
    : null;

  const currentColor = selectedAnnotation?.strokeColor ?? annotationDefaults.strokeColor;
  const currentWidth = selectedAnnotation?.strokeWidth ?? annotationDefaults.strokeWidth;

  const handleToolClick = (toolId: AnnotationToolType) => {
    setActiveAnnotationTool(activeAnnotationTool === toolId ? null : toolId);
    setSelectedAnnotationId(null);
  };

  const handleColorChange = (color: string) => {
    if (selectedAnnotation) {
      updateAnnotation(selectedAnnotation.id, { strokeColor: color });
    }
    setAnnotationDefaults({ strokeColor: color });
  };

  const handleWidthChange = (width: number) => {
    if (selectedAnnotation) {
      updateAnnotation(selectedAnnotation.id, { strokeWidth: width });
    }
    setAnnotationDefaults({ strokeWidth: width });
  };

  const totalItems = annotations.length + blurRegions.length;

  return (
    <SectionWrapper title="Draw & Markup" defaultOpen={true}>
      <div className="space-y-3">

        <div className="grid grid-cols-3 gap-1.5 p-1">
          {TOOLS.map((tool) => {
            const isActive = activeAnnotationTool === tool.id;
            return (
              <button
                key={tool.id}
                onClick={() => handleToolClick(tool.id)}
                title={`${tool.label}. Click, then draw on canvas`}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-2.5 rounded-md text-[11px] font-medium transition-all duration-150 border',
                  isActive
                    ? 'bg-foreground/[0.1] text-foreground border-foreground/20'
                    : 'bg-foreground/[0.04] text-muted-foreground border-foreground/10 hover:bg-foreground/[0.06] hover:text-foreground'
                )}
              >
                {tool.svg}
                <span className="leading-none">{tool.label}</span>
              </button>
            );
          })}
        </div>

        {activeAnnotationTool && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-md bg-foreground/[0.04] border border-foreground/10">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="relative inline-flex h-2 w-2 rounded-full bg-foreground/70" />
            </span>
            <span className="text-xs text-muted-foreground">
              {activeAnnotationTool === 'blur'
                ? 'Draw a region on the canvas to blur'
                : `Click and drag on canvas to draw ${activeAnnotationTool}`}
            </span>
          </div>
        )}

        {selectedAnnotation && !activeAnnotationTool && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-foreground/[0.04] border border-foreground/10">
            <div className="w-2.5 h-2.5 rounded-full bg-foreground/50 shrink-0" />
            <span className="text-xs text-muted-foreground">
              Editing <span className="font-medium capitalize text-foreground">{selectedAnnotation.type}</span>. Click canvas to deselect
            </span>
          </div>
        )}

        {activeAnnotationTool !== 'blur' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <span className="text-xs font-medium text-muted-foreground">Color</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {COLORS.map(({ value, name }) => (
                  <button
                    key={value}
                    onClick={() => handleColorChange(value)}
                    title={name}
                    className={cn(
                      'w-7 h-7 rounded-full transition-all duration-150 shrink-0',
                      currentColor === value
                        ? 'ring-1 ring-foreground/40 ring-offset-2 ring-offset-background scale-110'
                        : 'hover:scale-110'
                    )}
                    style={{
                      backgroundColor: value,
                      boxShadow: value === '#ffffff'
                        ? 'inset 0 0 0 1.5px color-mix(in srgb, var(--foreground) 20%, transparent)'
                        : '0 1px 2px rgba(0,0,0,0.15)',
                    }}
                  />
                ))}
                <div className="w-px h-5 bg-foreground/10 mx-0.5" />
                <label
                  title="Pick any color"
                  className={cn(
                    'relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full',
                    'border border-foreground/20 bg-foreground/[0.04] text-muted-foreground',
                    'transition-colors hover:bg-foreground/[0.08] hover:text-foreground'
                  )}
                >
                  <input
                    type="color"
                    value={currentColor}
                    onChange={(e) => handleColorChange(e.target.value)}
                    aria-label="Pick any color"
                    className="absolute inset-0 z-20 cursor-pointer opacity-0"
                  />
                  <ColorPickerIcon
                    size={13}
                    className="pointer-events-none relative z-10 mb-0.5"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1.5 border-t border-background/25"
                    style={{ backgroundColor: currentColor }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">Stroke</span>
              <Slider
                value={[currentWidth]}
                onValueChange={(v) => handleWidthChange(v[0])}
                min={1}
                max={24}
                step={1}
                valueDisplay={`${currentWidth}px`}
              />
            </div>
          </div>
        )}

        {activeAnnotationTool === 'blur' && (
          <div className="space-y-2.5 rounded-md border border-foreground/10 bg-foreground/[0.03] p-2.5">
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Blur style</span>
              <div className="grid grid-cols-3 gap-1">
                {BLUR_STYLES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setBlurDefaults({ style: option.id })}
                    aria-pressed={blurDefaults.style === option.id}
                    className={cn(
                      'rounded px-2 py-1.5 text-[11px] font-medium transition-colors border',
                      blurDefaults.style === option.id
                        ? 'bg-foreground text-background border-foreground'
                        : 'bg-foreground/[0.04] text-muted-foreground border-foreground/10 hover:text-foreground'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <SegmentedControl
              size="sm"
              ariaLabel="Default blur shape"
              options={BLUR_SHAPES}
              value={blurDefaults.shape}
              onChange={(shape) => setBlurDefaults({ shape: shape as BlurRegionShape })}
            />

            {blurDefaults.style !== 'solid' && (
              <Slider
                value={[blurDefaults.blurAmount]}
                onValueChange={(v) => setBlurDefaults({ blurAmount: v[0] })}
                min={2}
                max={60}
                step={1}
                label={blurDefaults.style === 'mosaic' ? 'Block size' : 'Blur radius'}
                valueDisplay={`${blurDefaults.blurAmount}px`}
              />
            )}

            {blurDefaults.style === 'frosted' && (
              <Slider
                value={[blurDefaults.glare]}
                onValueChange={(v) => setBlurDefaults({ glare: v[0] })}
                min={0}
                max={100}
                step={1}
                label="Glare & frost"
                valueDisplay={`${blurDefaults.glare}%`}
              />
            )}

            {blurDefaults.style === 'solid' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {SOLID_REDACT_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setBlurDefaults({ color: swatch })}
                    aria-label={`Solid color ${swatch}`}
                    className={cn(
                      'h-6 w-6 rounded border transition-transform hover:scale-105',
                      blurDefaults.color.toLowerCase() === swatch
                        ? 'ring-2 ring-foreground/60 ring-offset-1 ring-offset-background'
                        : 'border-foreground/20'
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
                <input
                  type="color"
                  value={blurDefaults.color}
                  onChange={(e) => setBlurDefaults({ color: e.target.value })}
                  aria-label="Pick solid redaction color"
                  className="h-6 w-8 cursor-pointer rounded border border-foreground/20 bg-transparent p-0.5"
                />
              </div>
            )}

            {blurDefaults.shape === 'rectangle' && (
              <Slider
                value={[blurDefaults.cornerRadius]}
                onValueChange={(v) => setBlurDefaults({ cornerRadius: v[0] })}
                min={0}
                max={64}
                step={1}
                label="Corner radius"
                valueDisplay={`${blurDefaults.cornerRadius}px`}
              />
            )}
          </div>
        )}

        {blurRegions.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground">Blur Regions</span>
            {blurRegions.map((region, index) => {
              const regionStyle = region.style ?? 'blur';
              const regionShape = region.shape ?? 'rectangle';
              const regionCorner = region.cornerRadius ?? 4;
              const regionGlare = region.glare ?? 35;
              const regionColor = region.color ?? '#0f172a';

              return (
                <div
                  key={region.id}
                  className="space-y-2 py-2 px-2.5 rounded-md bg-foreground/[0.04] border border-foreground/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Region #{index + 1}
                    </span>
                    <button
                      onClick={() => removeBlurRegion(region.id)}
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors shrink-0 rounded hover:bg-destructive/10"
                      title="Remove"
                    >
                      <Delete02Icon size={12} />
                    </button>
                  </div>

                  <SegmentedControl
                    size="sm"
                    ariaLabel={`Region ${index + 1} shape`}
                    options={BLUR_SHAPES}
                    value={regionShape}
                    onChange={(shape) =>
                      updateBlurRegion(region.id, { shape: shape as BlurRegionShape })
                    }
                  />

                  <div className="grid grid-cols-3 gap-1">
                    {BLUR_STYLES.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => updateBlurRegion(region.id, { style: option.id })}
                        aria-pressed={regionStyle === option.id}
                        className={cn(
                          'rounded px-1.5 py-1 text-[10px] font-medium transition-colors border',
                          regionStyle === option.id
                            ? 'bg-foreground text-background border-foreground'
                            : 'bg-background/60 text-muted-foreground border-foreground/10 hover:text-foreground'
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  {regionStyle !== 'solid' && (
                    <Slider
                      value={[region.blurAmount]}
                      onValueChange={(v) =>
                        updateBlurRegion(region.id, { blurAmount: v[0] })
                      }
                      min={2}
                      max={60}
                      step={1}
                      label={regionStyle === 'mosaic' ? 'Block' : 'Radius'}
                      valueDisplay={`${region.blurAmount}px`}
                    />
                  )}

                  {regionStyle === 'frosted' && (
                    <Slider
                      value={[regionGlare]}
                      onValueChange={(v) =>
                        updateBlurRegion(region.id, { glare: v[0] })
                      }
                      min={0}
                      max={100}
                      step={1}
                      label="Glare"
                      valueDisplay={`${regionGlare}%`}
                    />
                  )}

                  {regionStyle === 'solid' && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SOLID_REDACT_COLORS.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => updateBlurRegion(region.id, { color: swatch })}
                          aria-label={`Region ${index + 1} color ${swatch}`}
                          className={cn(
                            'h-5 w-5 rounded border transition-transform hover:scale-105',
                            regionColor.toLowerCase() === swatch
                              ? 'ring-2 ring-foreground/60 ring-offset-1 ring-offset-background'
                              : 'border-foreground/20'
                          )}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                      <input
                        type="color"
                        value={regionColor}
                        onChange={(e) => updateBlurRegion(region.id, { color: e.target.value })}
                        aria-label={`Pick color for region ${index + 1}`}
                        className="h-5 w-7 cursor-pointer rounded border border-foreground/20 bg-transparent p-0.5"
                      />
                    </div>
                  )}

                  {regionShape === 'rectangle' && (
                    <Slider
                      value={[regionCorner]}
                      onValueChange={(v) =>
                        updateBlurRegion(region.id, { cornerRadius: v[0] })
                      }
                      min={0}
                      max={64}
                      step={1}
                      label="Corners"
                      valueDisplay={`${regionCorner}px`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {totalItems > 0 && (
          <div className="flex items-center justify-between pt-2 border-t border-foreground/10">
            <span className="text-xs text-muted-foreground tabular-nums">
              {annotations.length > 0 && `${annotations.length} shape${annotations.length !== 1 ? 's' : ''}`}
              {annotations.length > 0 && blurRegions.length > 0 && ', '}
              {blurRegions.length > 0 && `${blurRegions.length} blur region${blurRegions.length !== 1 ? 's' : ''}`}
            </span>
            <button
              onClick={() => { clearAnnotations(); clearBlurRegions(); }}
              className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded-md hover:bg-destructive/10"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}
