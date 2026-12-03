'use client';

import React from 'react';
import { Download, CircleHelp } from 'lucide-react';

export type WorkspaceNavSection = 'studio' | 'batch' | 'presets' | 'guide';

interface HeaderBarProps {
  activeSection: WorkspaceNavSection;
  onSelectSection: (section: WorkspaceNavSection) => void;
  onOpenExport: () => void;
  onOpenHelp: () => void;
  batchCount: number;
}

export default function HeaderBar({
  activeSection,
  onSelectSection,
  onOpenExport,
  onOpenHelp,
  batchCount,
}: HeaderBarProps) {
  const navItems: { id: WorkspaceNavSection; label: string }[] = [
    { id: 'studio', label: 'Studio' },
    { id: 'batch', label: 'Bulk Import' },
    { id: 'presets', label: 'Label Presets' },
    { id: 'guide', label: 'Format Guide' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('studio')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
        >
          LabelPress
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[15px] h-0.5 bg-brand-600" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Help trigger + Primary export CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHelp}
            className="studio-btn-secondary inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            aria-label="How to use LabelPress"
            title="How to use"
          >
            <CircleHelp className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="studio-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>
              {batchCount > 1 ? `Export Batch (${batchCount})` : 'Export Batch'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
