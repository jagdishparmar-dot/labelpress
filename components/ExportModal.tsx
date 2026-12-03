'use client';

import React, { useState } from 'react';
import { X, FileArchive, FileText, Download, CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeSheetGridMetrics,
  exportBatchImagesZip,
  exportBatchPdf,
} from '@/lib/barcode/exporter';
import {
  BatchExportImageFormat,
  BatchItem,
  LabelConfig,
  PdfExportOptions,
  PdfOrientation,
  PdfPageSize,
} from '@/lib/barcode/types';
import { formatDimValue, PDF_PAGE_SIZES_MM } from '@/lib/barcode/units';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  singleItem: BatchItem;
  batchItems: BatchItem[];
  exportScope: 'single' | 'batch';
  onChangeExportScope: (scope: 'single' | 'batch') => void;
  config: LabelConfig;
}

type ExportTarget = 'zip' | 'pdf-per-label' | 'pdf-sheet';

export default function ExportModal({
  open,
  onClose,
  singleItem,
  batchItems,
  exportScope,
  onChangeExportScope,
  config,
}: ExportModalProps) {
  const [target, setTarget] = useState<ExportTarget>('pdf-sheet');
  const [imageFormat, setImageFormat] = useState<BatchExportImageFormat>('png');
  const [pdfOptions, setPdfOptions] = useState<PdfExportOptions>({
    layoutMode: 'sheet-grid',
    pageSize: 'letter',
    orientation: 'portrait',
    marginMm: 10,
    gapXMm: 4,
    gapYMm: 4,
    autoColumns: true,
    columns: 3,
    rows: 8,
    showCropMarks: true,
    showSheetHeader: true,
    sheetHeaderTitle: 'LabelPress Print Sheet',
  });

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const scopedItems = exportScope === 'single' ? [singleItem] : batchItems;
  const validItems = scopedItems.filter((i) => i.valid);
  const batchValidCount = batchItems.filter((i) => i.valid).length;
  const sheetMetrics = computeSheetGridMetrics(config, {
    ...pdfOptions,
    layoutMode: 'sheet-grid',
  });
  const totalSheets = Math.max(
    1,
    Math.ceil(validItems.length / Math.max(1, sheetMetrics.perPage))
  );

  const handleRunExport = async () => {
    setExportError(null);
    setExportSuccess(null);
    setIsExporting(true);
    setProgress({ done: 0, total: validItems.length });

    try {
      if (target === 'zip') {
        const count = await exportBatchImagesZip(
          validItems,
          config,
          imageFormat,
          (done, total) => setProgress({ done, total })
        );
        setExportSuccess(
          `Downloaded ${count} ${imageFormat.toUpperCase()} files in ZIP archive.`
        );
      } else {
        const mode = target === 'pdf-per-label' ? 'per-label' : 'sheet-grid';
        const count = await exportBatchPdf(
          validItems,
          config,
          { ...pdfOptions, layoutMode: mode },
          (done, total) => setProgress({ done, total })
        );
        setExportSuccess(
          mode === 'per-label'
            ? `Downloaded ${count}-page thermal label PDF.`
            : `Downloaded ${totalSheets}-sheet print grid PDF (${count} labels).`
        );
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Batch Export Settings"
            className="studio-card relative z-10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Batch Export
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {validItems.length} valid labels ·{' '}
                  {formatDimValue(config.width, config.unit)} ×{' '}
                  {formatDimValue(config.height, config.unit)} {config.unit} ·{' '}
                  {config.dpi} DPI
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Close export modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Source scope selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs font-semibold text-slate-700">
                  Export Source
                </span>
                <div className="studio-track grid grid-cols-2 gap-1 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setExportError(null);
                      setExportSuccess(null);
                      onChangeExportScope('single');
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                      exportScope === 'single'
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Single Entry ({singleItem.valid ? '1 valid' : 'invalid'})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportError(null);
                      setExportSuccess(null);
                      onChangeExportScope('batch');
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                      exportScope === 'batch'
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Batch Queue ({batchValidCount}/{batchItems.length})
                  </button>
                </div>
              </div>

              {validItems.length === 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
                  {exportScope === 'single'
                    ? `Current Single Entry payload is invalid: ${singleItem.error || 'please fix or use a valid sample before exporting.'}`
                    : 'No valid labels are queued in Batch Queue for the selected symbology.'}
                </div>
              )}

              {/* Target selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTarget('pdf-sheet')}
                  className={`p-3.5 text-left rounded-xl border transition-all duration-150 cursor-pointer ${
                    target === 'pdf-sheet'
                      ? 'border-brand-600 bg-gradient-to-b from-brand-50/80 to-brand-50/30 shadow-[0_4px_12px_-4px_rgba(200,52,13,0.18)]'
                      : 'border-slate-200 hover:border-slate-300 bg-gradient-to-b from-white to-slate-50/60 hover:-translate-y-[0.5px] shadow-xs'
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 mb-1.5 ${
                      target === 'pdf-sheet' ? 'text-brand-600' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-xs font-semibold text-slate-900">
                    PDF Print Sheet
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Multi-up grid on Letter / A4
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTarget('pdf-per-label')}
                  className={`p-3.5 text-left rounded-xl border transition-all duration-150 cursor-pointer ${
                    target === 'pdf-per-label'
                      ? 'border-brand-600 bg-gradient-to-b from-brand-50/80 to-brand-50/30 shadow-[0_4px_12px_-4px_rgba(200,52,13,0.18)]'
                      : 'border-slate-200 hover:border-slate-300 bg-gradient-to-b from-white to-slate-50/60 hover:-translate-y-[0.5px] shadow-xs'
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 mb-1.5 ${
                      target === 'pdf-per-label'
                        ? 'text-brand-600'
                        : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-xs font-semibold text-slate-900">
                    PDF Thermal Pages
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    1 exact-size label per page
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTarget('zip')}
                  className={`p-3.5 text-left rounded-xl border transition-all duration-150 cursor-pointer ${
                    target === 'zip'
                      ? 'border-brand-600 bg-gradient-to-b from-brand-50/80 to-brand-50/30 shadow-[0_4px_12px_-4px_rgba(200,52,13,0.18)]'
                      : 'border-slate-200 hover:border-slate-300 bg-gradient-to-b from-white to-slate-50/60 hover:-translate-y-[0.5px] shadow-xs'
                  }`}
                >
                  <FileArchive
                    className={`w-4 h-4 mb-1.5 ${
                      target === 'zip' ? 'text-brand-600' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="text-xs font-semibold text-slate-900">
                    ZIP Image Pack
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Individual PNG, SVG, or JPGs
                  </div>
                </button>
              </div>

              {target === 'zip' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                  <span className="block text-xs font-semibold text-slate-700">
                    Image File Format
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'png',
                          title: 'PNG Raster',
                          desc: `${config.dpi} DPI · Transparency`,
                        },
                        {
                          id: 'svg',
                          title: 'SVG Vector',
                          desc: 'Infinite scale · Physical units',
                        },
                        {
                          id: 'jpg',
                          title: 'JPG Raster',
                          desc: `${config.dpi} DPI · Compact size`,
                        },
                      ] as { id: BatchExportImageFormat; title: string; desc: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setImageFormat(opt.id)}
                        className={`p-3 text-left rounded-lg border transition-colors cursor-pointer ${
                          imageFormat === opt.id
                            ? 'bg-white border-brand-600 shadow-xs'
                            : 'bg-white/60 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {opt.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {opt.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {target === 'pdf-per-label' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
                  Generates a{' '}
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {validItems.length}-page
                  </span>{' '}
                  PDF where every page matches your exact custom dimensions (
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatDimValue(config.width, config.unit)} ×{' '}
                    {formatDimValue(config.height, config.unit)} {config.unit}
                  </span>
                  ). Ideal for Zebra, Rollo, Dymo, and Brother thermal label printers.
                </div>
              )}

              {target === 'pdf-sheet' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="md:col-span-7 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Paper Size
                        </label>
                        <select
                          value={pdfOptions.pageSize}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              pageSize: e.target.value as PdfPageSize,
                            }))
                          }
                          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {Object.entries(PDF_PAGE_SIZES_MM).map(([id, spec]) => (
                            <option key={id} value={id}>
                              {spec.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Orientation
                        </label>
                        <select
                          value={pdfOptions.orientation}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              orientation: e.target.value as PdfOrientation,
                            }))
                          }
                          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          <option value="portrait">Portrait</option>
                          <option value="landscape">Landscape</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Margin (mm)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={40}
                          value={pdfOptions.marginMm}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              marginMm: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full h-8 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Gap X (mm)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={pdfOptions.gapXMm}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              gapXMm: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full h-8 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Gap Y (mm)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={pdfOptions.gapYMm}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              gapYMm: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full h-8 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pdfOptions.showCropMarks}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              showCropMarks: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-brand-600"
                        />
                        <span>Print corner cut / crop marks</span>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pdfOptions.showSheetHeader}
                          onChange={(e) =>
                            setPdfOptions((p) => ({
                              ...p,
                              showSheetHeader: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-brand-600"
                        />
                        <span>Include sheet title & page index header</span>
                      </label>
                    </div>

                    {pdfOptions.showSheetHeader && (
                      <input
                        type="text"
                        value={pdfOptions.sheetHeaderTitle}
                        onChange={(e) =>
                          setPdfOptions((p) => ({
                            ...p,
                            sheetHeaderTitle: e.target.value,
                          }))
                        }
                        placeholder="Sheet header title"
                        className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                      />
                    )}
                  </div>

                  {/* Live Sheet Layout Diagram */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center bg-white border border-slate-200 rounded-lg p-3">
                    <div
                      className="border border-slate-300 bg-slate-50 shadow-xs relative flex items-center justify-center p-2"
                      style={{
                        width:
                          sheetMetrics.pageW >= sheetMetrics.pageH
                            ? '150px'
                            : `${Math.round(150 * (sheetMetrics.pageW / sheetMetrics.pageH))}px`,
                        height:
                          sheetMetrics.pageH >= sheetMetrics.pageW
                            ? '150px'
                            : `${Math.round(150 * (sheetMetrics.pageH / sheetMetrics.pageW))}px`,
                      }}
                    >
                      <div
                        className="grid gap-1 w-full h-full"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(8, sheetMetrics.cols)}, minmax(0, 1fr))`,
                          gridTemplateRows: `repeat(${Math.min(10, sheetMetrics.rows)}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({
                          length: Math.min(
                            80,
                            sheetMetrics.cols * sheetMetrics.rows
                          ),
                        }).map((_, idx) => (
                          <div
                            key={idx}
                            className="bg-brand-100 border border-brand-300 rounded-[1px]"
                          />
                        ))}
                      </div>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-600 mt-2.5 text-center">
                      {sheetMetrics.cols} × {sheetMetrics.rows} ={' '}
                      {sheetMetrics.perPage}/sheet · {totalSheets}{' '}
                      {totalSheets === 1 ? 'page' : 'pages'}
                    </div>
                  </div>
                </div>
              )}

              {/* Progress / Feedback */}
              {progress && isExporting && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono tabular-nums text-slate-600">
                    <span>Rendering labels...</span>
                    <span>
                      {progress.done} / {progress.total}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-600 transition-all duration-150"
                      style={{
                        width: `${Math.round(
                          (progress.done / Math.max(1, progress.total)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {exportSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{exportSuccess}</span>
                </div>
              )}

              {exportError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {exportError}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 bg-gradient-to-b from-slate-50/70 to-slate-100/60 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="studio-btn-secondary px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isExporting || validItems.length === 0}
                onClick={handleRunExport}
                className="studio-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white rounded-lg cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isExporting ? 'Generating Export...' : 'Download Export'}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
