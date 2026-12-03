'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FORMAT_MAP, validateBarcodeInput } from '@/lib/barcode/formats';
import { createBatchItem, revalidateBatchItems } from '@/lib/barcode/importer';
import { exportSingleImage, exportSinglePdf } from '@/lib/barcode/exporter';
import {
  DEFAULT_LABEL_CONFIG,
  exportSettingsJson,
  parseAndValidateSettingsJson,
} from '@/lib/barcode/settings';
import {
  BarcodeFormat,
  BatchExportImageFormat,
  BatchItem,
  DimensionPreset,
  LabelConfig,
} from '@/lib/barcode/types';
import { convertUnit } from '@/lib/barcode/units';
import HeaderBar, { WorkspaceNavSection } from './HeaderBar';
import InspectorPanel, { InspectorTab } from './InspectorPanel';
import PreviewStage from './PreviewStage';
import BatchManager from './BatchManager';
import ExportModal from './ExportModal';
import FormatGuideDrawer from './FormatGuideDrawer';

const INITIAL_FORMAT: BarcodeFormat = DEFAULT_LABEL_CONFIG.format;

const QUICK_FORMATS: { id: BarcodeFormat; label: string }[] = [
  { id: 'code128', label: 'Code 128' },
  { id: 'qrcode', label: 'QR Code' },
  { id: 'ean13', label: 'EAN-13' },
  { id: 'upca', label: 'UPC-A' },
  { id: 'datamatrix', label: 'Data Matrix' },
  { id: 'pdf417', label: 'PDF417' },
  { id: 'code39', label: 'Code 39' },
];

export default function BarcodeStudio() {
  const [config, setConfig] = useState<LabelConfig>(DEFAULT_LABEL_CONFIG);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('format');
  const [activeNav, setActiveNav] = useState<WorkspaceNavSection>('studio');

  const [inputMode, setInputMode] = useState<'single' | 'batch'>('single');
  const [singleValue, setSingleValue] = useState<string>(
    FORMAT_MAP[INITIAL_FORMAT].sampleValue
  );
  const [batchItems, setBatchItems] = useState<BatchItem[]>(() =>
    FORMAT_MAP[INITIAL_FORMAT].sampleBatch.map((val, i) =>
      createBatchItem(val, INITIAL_FORMAT, `Batch Label #${i + 1}`)
    )
  );
  const [activeBatchIndex, setActiveBatchIndex] = useState(0);

  const [exportOpen, setExportOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleFormatChange = (nextFormat: BarcodeFormat) => {
    const prevSpec = FORMAT_MAP[config.format];
    const nextSpec = FORMAT_MAP[nextFormat];

    setConfig((prev) => {
      const categoryChanged = prevSpec.category !== nextSpec.category;
      if (!categoryChanged) {
        return { ...prev, format: nextFormat };
      }
      return {
        ...prev,
        format: nextFormat,
        width: convertUnit(nextSpec.defaultSizeIn.width, 'in', prev.unit),
        height: convertUnit(nextSpec.defaultSizeIn.height, 'in', prev.unit),
      };
    });

    // If user still has the previous default sample, swap cleanly to new format sample
    if (singleValue.trim() === prevSpec.sampleValue) {
      setSingleValue(nextSpec.sampleValue);
    }

    setBatchItems((prev) => revalidateBatchItems(prev, nextFormat));
  };

  const handleApplyPreset = (preset: DimensionPreset) => {
    setConfig((prev) => ({
      ...prev,
      width: preset.width,
      height: preset.height,
      unit: preset.unit,
      padding: convertUnit(prev.padding, prev.unit, preset.unit),
    }));
  };

  const handleExportSettings = () => {
    exportSettingsJson(config);
    setSettingsFeedback({
      type: 'success',
      message: 'Settings exported as JSON.',
    });
  };

  const handleImportSettingsFile = async (file: File) => {
    try {
      const text = await file.text();
      const restored = parseAndValidateSettingsJson(text);
      const prevSample = FORMAT_MAP[config.format].sampleValue;
      const nextSpec = FORMAT_MAP[restored.format];
      const currentValidForNext = validateBarcodeInput(
        restored.format,
        singleValue
      ).valid;

      setConfig(restored);
      if (singleValue.trim() === prevSample || !currentValidForNext) {
        setSingleValue(nextSpec.sampleValue);
      }
      setBatchItems((prev) => revalidateBatchItems(prev, restored.format));
      setSettingsFeedback({
        type: 'success',
        message: `Restored from ${file.name}`,
      });
    } catch (err) {
      setSettingsFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to load settings JSON.',
      });
    }
  };

  const handleResetSettings = () => {
    const prevSample = FORMAT_MAP[config.format].sampleValue;
    setConfig(DEFAULT_LABEL_CONFIG);
    if (singleValue.trim() === prevSample || !validateBarcodeInput(DEFAULT_LABEL_CONFIG.format, singleValue).valid) {
      setSingleValue(FORMAT_MAP[DEFAULT_LABEL_CONFIG.format].sampleValue);
    }
    setBatchItems((prev) =>
      revalidateBatchItems(prev, DEFAULT_LABEL_CONFIG.format)
    );
    setSettingsFeedback({
      type: 'success',
      message: 'Restored default settings.',
    });
  };

  const handleNavSelect = (section: WorkspaceNavSection) => {
    if (section === 'guide') {
      setGuideOpen(true);
      return;
    }
    setActiveNav(section);
    if (section === 'presets') {
      setInspectorTab('size');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (section === 'batch') {
      setInputMode('batch');
      const el = document.getElementById('bulk-import-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activePreviewItem = useMemo(() => {
    if (inputMode === 'batch' && batchItems.length > 0) {
      const safeIdx = Math.min(activeBatchIndex, batchItems.length - 1);
      return batchItems[safeIdx];
    }
    return {
      value: singleValue,
      displayText: config.customDisplayText || undefined,
      filename: undefined,
    };
  }, [
    inputMode,
    batchItems,
    activeBatchIndex,
    singleValue,
    config.customDisplayText,
  ]);

  const exportTargetItems = useMemo(() => {
    if (inputMode === 'batch' && batchItems.length > 0) {
      return batchItems;
    }
    const singleItem = createBatchItem(
      singleValue,
      config.format,
      config.customDisplayText || undefined
    );
    return batchItems.length > 0 && inputMode === 'batch'
      ? batchItems
      : batchItems.length > 1 && activeNav === 'batch'
        ? batchItems
        : [singleItem, ...batchItems.filter((b) => b.value !== singleItem.value)].slice(
            0,
            batchItems.length > 0 && inputMode === 'single' ? 1 : undefined
          );
  }, [
    inputMode,
    batchItems,
    singleValue,
    config.format,
    config.customDisplayText,
    activeNav,
  ]);

  const modalItems =
    batchItems.length > 0
      ? inputMode === 'batch'
        ? batchItems
        : batchItems
      : exportTargetItems;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50/70 bg-[radial-gradient(ellipse_at_top,rgba(245,75,30,0.045),transparent_52%)]">
      <HeaderBar
        activeSection={activeNav}
        onSelectSection={handleNavSelect}
        onOpenExport={() => setExportOpen(true)}
        batchCount={batchItems.length}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Compact Studio Hero & Quick Format Bar */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2"
        >
          <div className="space-y-1 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Barcode & QR Code Generator
            </h1>
            <p className="text-sm text-slate-600">
              Configure 1D and 2D symbologies with exact physical dimensions, custom
              typography, and single or batch image and PDF export.
            </p>
          </div>

          <div
            aria-label="Quick symbology selector"
            className="studio-track flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full shrink-0"
          >
            {QUICK_FORMATS.map((f) => {
              const isSelected = config.format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleFormatChange(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                    isSelected
                      ? 'studio-thumb text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </motion.section>

        {/* Primary Split Workspace: Left Inspector Rail + Right Live Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 xl:col-span-4">
            <InspectorPanel
              activeTab={inspectorTab}
              onTabChange={setInspectorTab}
              config={config}
              onChangeConfig={setConfig}
              onChangeFormat={handleFormatChange}
              inputMode={inputMode}
              onChangeInputMode={setInputMode}
              singleValue={singleValue}
              onChangeSingleValue={setSingleValue}
              batchCount={batchItems.length}
              onJumpToBatch={() => {
                setInputMode('batch');
                document
                  .getElementById('bulk-import-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onApplyPreset={handleApplyPreset}
              onExportSettings={handleExportSettings}
              onImportSettingsFile={handleImportSettingsFile}
              onResetSettings={handleResetSettings}
              settingsFeedback={settingsFeedback}
            />
          </div>

          <div className="lg:col-span-8 xl:col-span-8">
            <PreviewStage
              config={config}
              activeItem={activePreviewItem}
              batchIndex={Math.min(
                activeBatchIndex,
                Math.max(0, batchItems.length - 1)
              )}
              batchTotal={batchItems.length}
              inputMode={inputMode}
              onPrevBatchItem={() =>
                setActiveBatchIndex((i) =>
                  batchItems.length === 0
                    ? 0
                    : (i - 1 + batchItems.length) % batchItems.length
                )
              }
              onNextBatchItem={() =>
                setActiveBatchIndex((i) =>
                  batchItems.length === 0 ? 0 : (i + 1) % batchItems.length
                )
              }
              onExportSingleImage={(fmt: BatchExportImageFormat) =>
                exportSingleImage(activePreviewItem, config, fmt)
              }
              onExportSinglePdf={() =>
                exportSinglePdf(activePreviewItem, config)
              }
            />
          </div>
        </div>

        {/* Bulk Import & Batch Queue Table */}
        <BatchManager
          format={config.format}
          items={batchItems}
          activeBatchIndex={activeBatchIndex}
          onSelectBatchIndex={(idx) => {
            setActiveBatchIndex(idx);
            setInputMode('batch');
          }}
          onUpdateItems={setBatchItems}
          onOpenExport={() => setExportOpen(true)}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            LabelPress · Client-side vector & print-DPI barcode generation
          </span>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline cursor-pointer"
          >
            Supported Formats & Character Rules
          </button>
        </div>
      </footer>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        items={
          inputMode === 'single' && batchItems.length === 0
            ? exportTargetItems
            : modalItems
        }
        config={config}
      />

      <FormatGuideDrawer
        open={guideOpen}
        activeFormat={config.format}
        onClose={() => setGuideOpen(false)}
        onApplyFormat={handleFormatChange}
      />
    </div>
  );
}
