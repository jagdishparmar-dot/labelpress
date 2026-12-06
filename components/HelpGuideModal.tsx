'use client';

import React, { useEffect } from 'react';
import {
  X,
  QrCode,
  Ruler,
  Type,
  FileSpreadsheet,
  Save,
  ArrowRight,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFormatGuide: () => void;
  onJumpToBulkImport: () => void;
}

const GUIDE_STEPS = [
  {
    number: '01.',
    title: 'Choose Symbology & Enter Data',
    icon: QrCode,
    description:
      'Pick any of the 15 supported 1D linear or 2D matrix formats from the top bar or Format tab. Use Single Entry for individual codes (with built-in QR templates for URLs, Wi-Fi, vCard, and Email) or switch to Batch Queue for multi-label jobs.',
  },
  {
    number: '02.',
    title: 'Pick a Label Preset or Custom Size',
    icon: Ruler,
    description:
      'Select any ready-to-print size from the upfront Standard Label Presets bar (thermal shipping, retail SKU, FBA, or square QR stickers), or open the Size & Unit tab to customize exact dimensions in inches (in), millimeters (mm), or centimeters (cm) and print DPI (96 to 600).',
  },
  {
    number: '03.',
    title: 'Customize Typography & Styling',
    icon: Type,
    description:
      'Place readable text Above, Below, Left, Right, or Hidden in the Typography tab, pick from print and monospace fonts, and fine-tune tracking, alignment, prefixes, or top captions. In Styling, configure colors, transparent backgrounds, borders, and QR module or finder eye shapes.',
  },
  {
    number: '04.',
    title: 'Bulk Import & Batch Export',
    icon: FileSpreadsheet,
    description:
      'Scroll to Bulk Data Import to paste lists, upload CSV/TSV/JSON files with column mapping, or generate padded numeric sequences. Download the active label directly as PNG, SVG, JPG, or PDF, or click Export Batch for a ZIP archive, 1-label-per-page thermal PDF, or Letter/A4 print sheet.',
  },
  {
    number: '05.',
    title: 'Save & Reuse Presets Across Sessions',
    icon: Save,
    description:
      'Use Save JSON at the bottom of the inspector panel to download all format, dimension, font, and style preferences into a portable preset file. Click Load JSON anytime later to restore the exact configuration automatically.',
  },
];

export default function HelpGuideModal({
  open,
  onClose,
  onOpenFormatGuide,
  onJumpToBulkImport,
}: HelpGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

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
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-guide-title"
            className="studio-card relative z-10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 flex items-center justify-between gap-4">
              <div>
                <h2
                  id="help-guide-title"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  How to Use LabelPress
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quick workflow guide for designing, importing, and exporting labels
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                aria-label="Close help guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
                {GUIDE_STEPS.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={step.number}
                      className="p-4 sm:p-5 flex items-start gap-4"
                    >
                      <div className="w-9 h-9 rounded-lg bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display text-sm font-semibold text-slate-900">
                          <span className="font-mono tabular-nums text-brand-600 mr-1.5">
                            {step.number}
                          </span>
                          {step.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">Tip:</span> Use{' '}
                  <span className="font-medium text-slate-800">Dark Stage</span> on
                  the preview toolbar to inspect light-colored or transparent
                  labels before exporting.
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFormatGuide();
                    }}
                    className="studio-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <span>Format Rules</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToBulkImport();
                    }}
                    className="studio-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <span>Bulk Import</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 bg-gradient-to-b from-slate-50/70 to-slate-100/60 flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="studio-btn-primary px-5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                Got It
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
