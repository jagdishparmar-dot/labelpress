'use client';

import React, { useState } from 'react';
import { Ruler, SlidersHorizontal, Check } from 'lucide-react';
import { DimensionPreset, LabelConfig, PresetGroup } from '@/lib/barcode/types';
import { DIMENSION_PRESETS, formatDimValue } from '@/lib/barcode/units';

type PresetFilter = 'popular' | PresetGroup | 'all';

interface LabelPresetsBarProps {
  config: LabelConfig;
  onApplyPreset: (preset: DimensionPreset) => void;
  onOpenCustomSize: () => void;
}

const FILTER_TABS: { id: PresetFilter; label: string }[] = [
  { id: 'popular', label: 'Popular' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'retail', label: 'Retail & Asset' },
  { id: 'qr', label: 'QR & 2D' },
  { id: 'all', label: `All (${DIMENSION_PRESETS.length})` },
];

export default function LabelPresetsBar({
  config,
  onApplyPreset,
  onOpenCustomSize,
}: LabelPresetsBarProps) {
  const [filter, setFilter] = useState<PresetFilter>('popular');

  const isPresetMatch = (preset: DimensionPreset) =>
    preset.unit === config.unit &&
    Math.abs(preset.width - config.width) < 0.01 &&
    Math.abs(preset.height - config.height) < 0.01;

  const activePreset = DIMENSION_PRESETS.find(isPresetMatch) || null;

  const visiblePresets = DIMENSION_PRESETS.filter((preset) => {
    if (filter === 'popular') return Boolean(preset.popular);
    if (filter === 'all') return true;
    return preset.presetGroup === filter;
  });

  return (
    <section
      id="label-presets-section"
      aria-label="Standard label presets"
      className="studio-card rounded-2xl overflow-hidden"
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Standard Label Presets
              </h2>
              {activePreset ? (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-medium bg-brand-50 text-brand-700 border border-brand-200 rounded-md">
                  {activePreset.shortTitle}
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-xs font-mono text-slate-500 bg-slate-100 rounded-md">
                  Custom ({formatDimValue(config.width, config.unit)}×
                  {formatDimValue(config.height, config.unit)} {config.unit})
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">
              Pick a ready-to-print label size to apply dimensions and quiet zone instantly
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="studio-track flex items-center gap-0.5 p-0.5 rounded-lg overflow-x-auto max-w-full">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                    active
                      ? 'studio-thumb text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenCustomSize}
            className="studio-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 rounded-lg whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            title="Customize exact dimensions in Size & Unit"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Custom Size</span>
          </button>
        </div>
      </div>

      {/* Preset Cards Grid */}
      <div className="p-3.5 sm:p-4 bg-slate-50/40">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {visiblePresets.map((preset) => {
            const selected = isPresetMatch(preset);
            const ratio = preset.width / preset.height;
            const boxW = ratio >= 1 ? 22 : Math.max(10, Math.round(22 * ratio));
            const boxH = ratio >= 1 ? Math.max(10, Math.round(22 / ratio)) : 22;

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`group relative text-left p-2.5 rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 flex flex-col justify-between gap-1.5 ${
                  selected
                    ? 'border-brand-600 bg-gradient-to-b from-brand-50/85 to-white shadow-[0_3px_10px_-3px_rgba(200,52,13,0.22)] ring-1 ring-brand-600/15'
                    : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/70 hover:border-slate-300 hover:-translate-y-[1px] shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {preset.shortTitle}
                    </div>
                    <div
                      className={`text-xs font-mono tabular-nums mt-0.5 ${
                        selected ? 'text-brand-700 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {formatDimValue(preset.width, preset.unit)} ×{' '}
                      {formatDimValue(preset.height, preset.unit)} {preset.unit}
                    </div>
                  </div>

                  {/* Proportional label silhouette */}
                  <div
                    className="w-6 h-6 flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    {selected ? (
                      <span className="w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : (
                      <span
                        className="rounded-[2px] border border-slate-300 bg-slate-100/80 group-hover:border-brand-400 group-hover:bg-brand-50/60 transition-colors"
                        style={{ width: `${boxW}px`, height: `${boxH}px` }}
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <span className="text-[11px] text-slate-500 truncate">
                    {preset.description}
                  </span>
                  <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
                    {preset.recommendedCategory === 'any'
                      ? '1D/2D'
                      : preset.recommendedCategory}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
