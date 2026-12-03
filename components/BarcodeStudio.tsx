'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  FORMAT_MAP,
  isDefaultSampleBatch,
  isDefaultSampleValue,
  validateBarcodeInput,
} from '@/lib/barcode/formats';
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
import LabelPresetsBar from './LabelPresetsBar';
import PreviewStage from './PreviewStage';
import BatchManager from './BatchManager';
import ExportModal from './ExportModal';
import FormatGuideDrawer from './FormatGuideDrawer';
import HelpGuideModal from './HelpGuideModal';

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

function buildSampleBatchForFormat(format: BarcodeFormat): BatchItem[] {
  const spec = FORMAT_MAP[format];
  return spec.sampleBatch.map((val, i) =>
    createBatchItem(val, format, `${spec.shortName} #${i + 1}`)
  );
}

function syncBatchForFormat(
  prevBatch: BatchItem[],
  nextFormat: BarcodeFormat
): BatchItem[] {
  if (isDefaultSampleBatch(prevBatch)) {
    return buildSampleBatchForFormat(nextFormat);
  }
  return revalidateBatchItems(prevBatch, nextFormat);
}

export default function BarcodeStudio() {
  const [config, setConfig] = useState<LabelConfig>(DEFAULT_LABEL_CONFIG);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('format');
  const [activeNav, setActiveNav] = useState<WorkspaceNavSection>('studio');

  const [inputMode, setInputMode] = useState<'single' | 'batch'>('single');
  const [singleValue, setSingleValue] = useState<string>(
    FORMAT_MAP[INITIAL_FORMAT].sampleValue
  );
  const customDraftsRef = useRef<Partial<Record<BarcodeFormat, string>>>({});
  const [batchItems, setBatchItems] = useState<BatchItem[]>(() =>
    buildSampleBatchForFormat(INITIAL_FORMAT)
  );
  const [activeBatchIndex, setActiveBatchIndex] = useState(0);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState<'single' | 'batch'>('single');
  const [guideOpen, setGuideOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSingleValueChange = (val: string) => {
    setSingleValue(val);
    if (!isDefaultSampleValue(val) && val.trim() !== '') {
      customDraftsRef.current[config.format] = val;
    } else if (val.trim() === '') {
      delete customDraftsRef.current[config.format];
    }
  };

  const handleUpdateBatchItems = (nextItems: BatchItem[]) => {
    setBatchItems(nextItems);
    setActiveBatchIndex((prevIdx) =>
      nextItems.length === 0 ? 0 : Math.min(prevIdx, nextItems.length - 1)
    );
  };

  const syncPayloadsForFormatSwitch = (
    prevFormat: BarcodeFormat,
    nextFormat: BarcodeFormat
  ) => {
    if (prevFormat === nextFormat) return;
    const nextSpec = FORMAT_MAP[nextFormat];
    const trimmedCurrent = singleValue.trim();
    if (trimmedCurrent !== '' && !isDefaultSampleValue(trimmedCurrent)) {
      customDraftsRef.current[prevFormat] = singleValue;
    }

    const savedNextDraft = customDraftsRef.current[nextFormat];
    if (trimmedCurrent === '' || isDefaultSampleValue(trimmedCurrent)) {
      setSingleValue(savedNextDraft ?? nextSpec.sampleValue);
    } else if (validateBarcodeInput(nextFormat, singleValue).valid) {
      setSingleValue(singleValue);
    } else if (savedNextDraft && validateBarcodeInput(nextFormat, savedNextDraft).valid) {
      setSingleValue(savedNextDraft);
    }

    setBatchItems((prev) => syncBatchForFormat(prev, nextFormat));
  };

  const handleFormatChange = (nextFormat: BarcodeFormat) => {
    if (nextFormat === config.format) return;
    const prevFormat = config.format;
    const prevSpec = FORMAT_MAP[prevFormat];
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

    syncPayloadsForFormatSwitch(prevFormat, nextFormat);
  };

  const handleApplyPreset = (preset: DimensionPreset) => {
    const prevFormat = config.format;
    const prevSpec = FORMAT_MAP[prevFormat];
    let nextFormat = prevFormat;

    if (
      preset.recommendedCategory !== 'any' &&
      prevSpec.category !== preset.recommendedCategory
    ) {
      nextFormat = preset.recommendedCategory === '2D' ? 'qrcode' : 'code128';
    }

    setConfig((prev) => ({
      ...prev,
      format: nextFormat,
      width: preset.width,
      height: preset.height,
      unit: preset.unit,
      padding: preset.defaultPadding,
    }));

    if (nextFormat !== prevFormat) {
      syncPayloadsForFormatSwitch(prevFormat, nextFormat);
    }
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
      const nextSpec = FORMAT_MAP[restored.format];
      const currentValidForNext = validateBarcodeInput(
        restored.format,
        singleValue
      ).valid;

      setConfig(restored);
      if (isDefaultSampleValue(singleValue) || !currentValidForNext) {
        setSingleValue(nextSpec.sampleValue);
      }
      setBatchItems((prev) => syncBatchForFormat(prev, restored.format));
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
    const defaultFormat = DEFAULT_LABEL_CONFIG.format;
    setConfig(DEFAULT_LABEL_CONFIG);
    if (
      isDefaultSampleValue(singleValue) ||
      !validateBarcodeInput(defaultFormat, singleValue).valid
    ) {
      setSingleValue(FORMAT_MAP[defaultFormat].sampleValue);
    }
    setBatchItems((prev) => syncBatchForFormat(prev, defaultFormat));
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
      const el = document.getElementById('label-presets-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (section === 'batch') {
      setInputMode('batch');
      const el = document.getElementById('bulk-import-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const safeBatchIndex =
    batchItems.length === 0
      ? 0
      : Math.min(activeBatchIndex, batchItems.length - 1);

  const activePreviewItem = useMemo(() => {
    if (inputMode === 'batch') {
      if (batchItems.length > 0) {
        return batchItems[safeBatchIndex];
      }
      return {
        value: '',
        displayText: undefined,
        filename: undefined,
      };
    }
    return {
      value: singleValue,
      displayText: config.customDisplayText || undefined,
      filename: undefined,
    };
  }, [
    inputMode,
    batchItems,
    safeBatchIndex,
    singleValue,
    config.customDisplayText,
  ]);

  const batchValidCount = useMemo(
    () => batchItems.filter((item) => item.valid).length,
    [batchItems]
  );

  const singleExportItem = useMemo(
    () =>
      createBatchItem(
        singleValue,
        config.format,
        config.customDisplayText || undefined
      ),
    [singleValue, config.format, config.customDisplayText]
  );

  const handleUseSampleFromStage = () => {
    if (inputMode === 'batch') {
      handleUpdateBatchItems(buildSampleBatchForFormat(config.format));
      setActiveBatchIndex(0);
    } else {
      setSingleValue(FORMAT_MAP[config.format].sampleValue);
      delete customDraftsRef.current[config.format];
    }
  };

  const handleApplyAutoFixFromStage = (fixedValue: string) => {
    if (inputMode === 'batch') {
      if (batchItems.length === 0) return;
      const target = batchItems[safeBatchIndex];
      const updated = batchItems.map((item) => {
        if (item.id !== target.id) return item;
        const rebuilt = createBatchItem(
          fixedValue,
          config.format,
          item.displayText,
          item.filename
        );
        return { ...rebuilt, id: item.id };
      });
      handleUpdateBatchItems(updated);
    } else {
      handleSingleValueChange(fixedValue);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50/70 bg-[radial-gradient(ellipse_at_top,rgba(245,75,30,0.045),transparent_52%)]">
      <HeaderBar
        activeSection={activeNav}
        onSelectSection={handleNavSelect}
        onOpenExport={() => {
          setExportScope(inputMode);
          setExportOpen(true);
        }}
        onOpenHelp={() => setHelpOpen(true)}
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

        {/* Upfront Standard Label Presets */}
        <LabelPresetsBar
          config={config}
          onApplyPreset={handleApplyPreset}
          onOpenCustomSize={() => setInspectorTab('size')}
        />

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
              onChangeSingleValue={handleSingleValueChange}
              batchCount={batchItems.length}
              batchValidCount={batchValidCount}
              onJumpToBatch={() => {
                setInputMode('batch');
                document
                  .getElementById('bulk-import-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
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
              batchIndex={safeBatchIndex}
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
              onUseSample={handleUseSampleFromStage}
              onApplyAutoFix={handleApplyAutoFixFromStage}
              onSwitchToSingle={() => setInputMode('single')}
            />
          </div>
        </div>

        {/* Bulk Import & Batch Queue Table */}
        <BatchManager
          format={config.format}
          items={batchItems}
          activeBatchIndex={safeBatchIndex}
          onSelectBatchIndex={(idx) => {
            setActiveBatchIndex(idx);
            setInputMode('batch');
          }}
          onUpdateItems={handleUpdateBatchItems}
          onOpenExport={() => {
            setExportScope('batch');
            setExportOpen(true);
          }}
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
        singleItem={singleExportItem}
        batchItems={batchItems}
        exportScope={exportScope}
        onChangeExportScope={setExportScope}
        config={config}
      />

      <FormatGuideDrawer
        open={guideOpen}
        activeFormat={config.format}
        onClose={() => setGuideOpen(false)}
        onApplyFormat={handleFormatChange}
      />

      <HelpGuideModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        onOpenFormatGuide={() => setGuideOpen(true)}
        onJumpToBulkImport={() => handleNavSelect('batch')}
      />
    </div>
  );
}
