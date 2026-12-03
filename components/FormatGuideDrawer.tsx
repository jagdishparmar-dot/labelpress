'use client';

import React from 'react';
import { X, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BARCODE_FORMATS } from '@/lib/barcode/formats';
import { BarcodeFormat } from '@/lib/barcode/types';

interface FormatGuideDrawerProps {
  open: boolean;
  activeFormat: BarcodeFormat;
  onClose: () => void;
  onApplyFormat: (format: BarcodeFormat) => void;
}

export default function FormatGuideDrawer({
  open,
  activeFormat,
  onClose,
  onApplyFormat,
}: FormatGuideDrawerProps) {
  const twoD = BARCODE_FORMATS.filter((f) => f.category === '2D');
  const oneD = BARCODE_FORMATS.filter((f) => f.category === '1D');

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-white border-l border-slate-200 h-full flex flex-col"
            aria-label="Supported barcode and QR format specifications"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Symbology Reference
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  15 supported 2D matrix and 1D linear barcode standards
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Close format guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-8">
              <section>
                <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-3">
                  2D Matrix Codes
                </h3>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                  {twoD.map((spec) => {
                    const isSelected = spec.id === activeFormat;
                    return (
                      <div
                        key={spec.id}
                        className={`p-4 flex items-start justify-between gap-4 ${
                          isSelected ? 'bg-brand-50/70' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-slate-900">
                              {spec.name}
                            </span>
                            <span className="text-xs text-slate-400">·</span>
                            <span className="text-xs font-mono text-slate-500 tabular-nums">
                              {spec.defaultSizeIn.width} × {spec.defaultSizeIn.height} in
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {spec.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            Payload: {spec.characterRule}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyFormat(spec.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 border border-brand-200 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          <span>{isSelected ? 'Active' : 'Use Format'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-3">
                  1D Linear Barcodes
                </h3>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                  {oneD.map((spec) => {
                    const isSelected = spec.id === activeFormat;
                    return (
                      <div
                        key={spec.id}
                        className={`p-4 flex items-start justify-between gap-4 ${
                          isSelected ? 'bg-brand-50/70' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-slate-900">
                              {spec.name}
                            </span>
                            <span className="text-xs text-slate-400">·</span>
                            <span className="text-xs font-mono text-slate-500 tabular-nums">
                              {spec.defaultSizeIn.width} × {spec.defaultSizeIn.height} in
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {spec.description}
                          </p>
                          <p className="text-xs text-slate-500">
                            Rules: {spec.characterRule}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyFormat(spec.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 border border-brand-200 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          <span>{isSelected ? 'Active' : 'Use Format'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
