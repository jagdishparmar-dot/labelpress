'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  Sun,
  Moon,
  AlertTriangle,
  RotateCcw,
  Wand2,
  Layers,
} from 'lucide-react';
import {
  ensureLabelFontLoaded,
  FORMAT_MAP,
  tryAutoFixValue,
  validateBarcodeInput,
} from '@/lib/barcode/formats';
import { renderLabelToCanvas, renderLabelToSVG } from '@/lib/barcode/renderer';
import { BatchExportImageFormat, BatchItem, LabelConfig } from '@/lib/barcode/types';
import { formatDimValue, toMm, toPixels } from '@/lib/barcode/units';

interface PreviewStageProps {
  config: LabelConfig;
  activeItem: Pick<BatchItem, 'value' | 'displayText' | 'filename'>;
  batchIndex: number;
  batchTotal: number;
  inputMode: 'single' | 'batch';
  onPrevBatchItem: () => void;
  onNextBatchItem: () => void;
  onExportSingleImage: (format: BatchExportImageFormat) => Promise<void>;
  onExportSinglePdf: () => Promise<void>;
  onUseSample?: () => void;
  onApplyAutoFix?: (fixedValue: string) => void;
  onSwitchToSingle?: () => void;
}

export default function PreviewStage({
  config,
  activeItem,
  batchIndex,
  batchTotal,
  inputMode,
  onPrevBatchItem,
  onNextBatchItem,
  onExportSingleImage,
  onExportSinglePdf,
  onUseSample,
  onApplyAutoFix,
  onSwitchToSingle,
}: PreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [darkBackdrop, setDarkBackdrop] = useState(false);
  const [zoomScale, setZoomScale] = useState<'fit' | 1 | 1.5>('fit');
  const [runtimeErrorState, setRuntimeErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [fontReadyTick, setFontReadyTick] = useState(0);

  useEffect(() => {
    let active = true;
    void ensureLabelFontLoaded(
      config.fontId,
      config.fontWeight,
      Boolean(config.secondaryCaption.trim())
    ).then(() => {
      if (active) {
        setFontReadyTick((t) => t + 1);
      }
    });
    return () => {
      active = false;
    };
  }, [config.fontId, config.fontWeight, config.secondaryCaption]);

  const isEmptyBatch = inputMode === 'batch' && batchTotal === 0;
  const currentRenderKey = `${inputMode}:${config.format}:${config.qrEcc}:${activeItem.value}:${activeItem.displayText ?? ''}`;
  const validation = !isEmptyBatch
    ? validateBarcodeInput(config.format, activeItem.value)
    : { valid: true, normalized: '' };
  const validationError = !isEmptyBatch && !validation.valid
    ? validation.error || 'Invalid payload for selected format.'
    : null;
  const runtimeError =
    !isEmptyBatch && runtimeErrorState?.key === currentRenderKey
      ? runtimeErrorState.message
      : null;
  const renderError = validationError || runtimeError;

  const widthMm = toMm(config.width, config.unit);
  const heightMm = toMm(config.height, config.unit);
  const pxW = toPixels(config.width, config.unit, config.dpi);
  const pxH = toPixels(config.height, config.unit, config.dpi);
  const formatSpec = FORMAT_MAP[config.format];
  const autoFixCandidate =
    !isEmptyBatch && renderError
      ? tryAutoFixValue(config.format, activeItem.value)
      : null;

  // 96px/in = 3.7795px/mm for 1:1 physical screen preview
  const screenPxW = Math.round(widthMm * 3.7795);
  const screenPxH = Math.round(heightMm * 3.7795);

  useEffect(() => {
    if (isEmptyBatch || !validation.valid) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    // Preview at min 220 DPI so canvas is always crisp on Retina screens
    const previewDpi = Math.max(220, config.dpi);
    const res = renderLabelToCanvas(
      canvas,
      activeItem.value,
      activeItem.displayText,
      config,
      previewDpi,
      false
    );

    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      if (!res.valid) {
        setRuntimeErrorState({
          key: currentRenderKey,
          message: res.error || 'Invalid payload for selected format.',
        });
      } else {
        setRuntimeErrorState((prev) =>
          prev && prev.key === currentRenderKey ? null : prev
        );
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [
    config,
    activeItem.value,
    activeItem.displayText,
    isEmptyBatch,
    validation.valid,
    currentRenderKey,
    fontReadyTick,
  ]);

  const handleCopySvg = async () => {
    if (isEmptyBatch || renderError) return;
    const res = renderLabelToSVG(activeItem.value, activeItem.displayText, config);
    if (!res.valid) return;
    try {
      await navigator.clipboard.writeText(res.svg);
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleSingleDownload = async (
    kind: BatchExportImageFormat | 'pdf'
  ) => {
    if (isEmptyBatch || renderError) return;
    setExportingKey(kind);
    try {
      if (kind === 'pdf') {
        await onExportSinglePdf();
      } else {
        await onExportSingleImage(kind);
      }
    } catch (err) {
      setRuntimeErrorState({
        key: currentRenderKey,
        message:
          err instanceof Error ? err.message : 'Unable to export current label.',
      });
    } finally {
      setExportingKey(null);
    }
  };

  // Compute CSS display box sizing
  const aspectRatio = widthMm / Math.max(1, heightMm);
  const canvasStyle: React.CSSProperties =
    zoomScale === 'fit'
      ? {
          width: '100%',
          maxWidth: aspectRatio >= 1 ? '440px' : `${Math.round(340 * aspectRatio)}px`,
          aspectRatio: `${widthMm} / ${heightMm}`,
        }
      : {
          width: `${Math.round(screenPxW * zoomScale)}px`,
          height: `${Math.round(screenPxH * zoomScale)}px`,
        };

  const stageHasBlocker = isEmptyBatch || Boolean(renderError);

  return (
    <section className="studio-card rounded-2xl flex flex-col overflow-hidden">
      {/* Stage Top Toolbar */}
      <div className="px-5 py-3 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
          <span className="font-semibold text-slate-900 whitespace-nowrap">
            {formatSpec.name}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums whitespace-nowrap">
            {formatDimValue(config.width, config.unit)} ×{' '}
            {formatDimValue(config.height, config.unit)} {config.unit}
          </span>
          <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
            ·
          </span>
          <span className="font-mono tabular-nums whitespace-nowrap hidden sm:inline">
            {pxW}×{pxH} px @ {config.dpi} DPI
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Zoom switcher */}
          <div className="studio-track flex items-center gap-0.5 p-0.5 rounded-lg">
            {(
              [
                { id: 'fit', label: 'Fit' },
                { id: 1, label: '100%' },
                { id: 1.5, label: '150%' },
              ] as const
            ).map((z) => (
              <button
                key={String(z.id)}
                type="button"
                onClick={() => setZoomScale(z.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  zoomScale === z.id
                    ? 'studio-thumb text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDarkBackdrop((d) => !d)}
            className="studio-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            title="Toggle stage backdrop"
          >
            {darkBackdrop ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light Stage</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark Stage</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopySvg}
            disabled={stageHasBlocker}
            className="studio-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            {copiedSvg ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Copied SVG</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy SVG</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Preview Canvas Viewport */}
      <div
        className={`relative min-h-[360px] flex-1 flex flex-col items-center justify-center p-8 overflow-auto transition-colors duration-200 ${
          darkBackdrop ? 'stage-grid-dark' : 'stage-grid-light'
        }`}
      >
        {isEmptyBatch ? (
          <div className="max-w-sm bg-white border border-slate-200 rounded-xl p-5 text-center space-y-3 shadow-sm">
            <Layers
              className="w-6 h-6 text-brand-600 mx-auto"
              aria-hidden="true"
            />
            <div className="text-sm font-semibold text-slate-900">
              Batch queue is empty
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Add rows, paste a list, or upload a CSV/JSON file in the Batch Queue
              below, or switch back to Single Entry.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {onUseSample && (
                <button
                  type="button"
                  onClick={onUseSample}
                  className="studio-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Load Sample {formatSpec.shortName} Batch</span>
                </button>
              )}
              {onSwitchToSingle && (
                <button
                  type="button"
                  onClick={onSwitchToSingle}
                  className="studio-btn-secondary px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
                >
                  Switch to Single Entry
                </button>
              )}
            </div>
          </div>
        ) : (
          renderError && (
            <div className="max-w-md bg-white border border-red-200 rounded-xl p-5 text-center space-y-2.5 shadow-sm">
              <AlertTriangle
                className="w-6 h-6 text-red-600 mx-auto"
                aria-hidden="true"
              />
              <div className="text-sm font-semibold text-slate-900">
                Cannot encode {formatSpec.name}
              </div>
              {activeItem.value.trim() && (
                <div className="px-2.5 py-1 bg-slate-100 rounded text-xs font-mono text-slate-700 truncate max-w-full">
                  {activeItem.value}
                </div>
              )}
              <p className="text-xs text-red-700 leading-relaxed">{renderError}</p>
              <p className="text-xs text-slate-500">
                Rule: {formatSpec.characterRule}
              </p>
              {(autoFixCandidate || onUseSample || (inputMode === 'batch' && onSwitchToSingle)) && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1.5">
                  {autoFixCandidate && onApplyAutoFix && (
                    <button
                      type="button"
                      onClick={() => onApplyAutoFix(autoFixCandidate)}
                      className="studio-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Fix to {autoFixCandidate}</span>
                    </button>
                  )}
                  {onUseSample && (
                    <button
                      type="button"
                      onClick={onUseSample}
                      className="studio-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {inputMode === 'batch'
                          ? `Load Valid ${formatSpec.shortName} Batch`
                          : `Use Valid Sample`}
                      </span>
                    </button>
                  )}
                  {inputMode === 'batch' && onSwitchToSingle && (
                    <button
                      type="button"
                      onClick={onSwitchToSingle}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Single Entry
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        )}

        {/* Always keep canvas mounted in the DOM so canvasRef is never null across error/mode transitions */}
        <div className={stageHasBlocker ? 'hidden' : 'flex flex-col items-center gap-3'}>
          {/* Top width ruler readout */}
          <div
            className={`text-xs font-mono tabular-nums flex items-center gap-2 ${
              darkBackdrop ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            <span>
              {formatDimValue(config.width, config.unit)} {config.unit}
            </span>
            <span aria-hidden="true">×</span>
            <span>
              {formatDimValue(config.height, config.unit)} {config.unit}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {widthMm.toFixed(1)} × {heightMm.toFixed(1)} mm
            </span>
          </div>

          {/* Label Surface Container */}
          <div
            className={`relative ${
              darkBackdrop
                ? 'studio-label-plinth-dark'
                : 'studio-label-plinth-light'
            } ${config.transparentBg ? 'checkerboard-alpha' : ''}`}
            style={{
              borderRadius: `${Math.min(24, config.cornerRadiusMm * 3.78)}px`,
            }}
          >
            <canvas
              ref={canvasRef}
              style={canvasStyle}
              className="block"
              aria-label={`${formatSpec.name} preview for ${activeItem.value}`}
            />
          </div>
        </div>
      </div>

      {/* Stage Bottom Bar: Batch Stepper + Single Export Actions */}
      <div className="px-5 py-3.5 border-t border-slate-200/80 bg-gradient-to-b from-slate-50/70 to-slate-100/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {inputMode === 'batch' ? (
            batchTotal > 0 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevBatchItem}
                  disabled={batchTotal <= 1}
                  className="studio-btn-secondary p-1.5 rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  aria-label="Previous batch item"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                  Item {batchIndex + 1} of {batchTotal}
                </span>
                <button
                  type="button"
                  onClick={onNextBatchItem}
                  disabled={batchTotal <= 1}
                  className="studio-btn-secondary p-1.5 rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  aria-label="Next batch item"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-slate-500 truncate max-w-[200px] ml-1">
                  {activeItem.value}
                </span>
              </div>
            ) : (
              <div className="text-xs text-slate-500">Batch queue: 0 items</div>
            )
          ) : (
            <div className="text-xs text-slate-500 truncate max-w-[300px]">
              Active payload:{' '}
              <span className="font-mono text-slate-800">
                {activeItem.value || '—'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-slate-500 mr-1 hidden sm:inline">
            Download current:
          </span>
          {(['png', 'svg', 'jpg'] as BatchExportImageFormat[]).map((fmt) => (
            <button
              key={fmt}
              type="button"
              disabled={stageHasBlocker || exportingKey !== null}
              onClick={() => handleSingleDownload(fmt)}
              className="studio-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg uppercase cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>{exportingKey === fmt ? '...' : fmt}</span>
            </button>
          ))}
          <button
            type="button"
            disabled={stageHasBlocker || exportingKey !== null}
            onClick={() => handleSingleDownload('pdf')}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-b from-slate-800 to-slate-950 hover:from-slate-700 hover:to-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_6px_-1px_rgba(15,23,42,0.3)] hover:-translate-y-[0.5px] active:translate-y-[0.5px] rounded-lg uppercase transition-all duration-150 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>{exportingKey === 'pdf' ? '...' : 'PDF'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
