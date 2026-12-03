'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  Plus,
  Trash2,
  Search,
  ListPlus,
  Eye,
  FileSpreadsheet,
  Hash,
  AlertCircle,
  CheckCircle2,
  Download,
  Wand2,
} from 'lucide-react';
import { FORMAT_MAP, tryAutoFixValue } from '@/lib/barcode/formats';
import {
  createBatchItem,
  generateSequenceBatch,
  mapTableToBatchItems,
  ParsedTableData,
  parsePlainList,
  parseSpreadsheetOrJsonFile,
} from '@/lib/barcode/importer';
import { BarcodeFormat, BatchItem } from '@/lib/barcode/types';

type ImportModeTab = 'paste' | 'file' | 'sequence';
type QueueFilter = 'all' | 'valid' | 'invalid';

interface BatchManagerProps {
  format: BarcodeFormat;
  items: BatchItem[];
  activeBatchIndex: number;
  onSelectBatchIndex: (index: number) => void;
  onUpdateItems: (nextItems: BatchItem[]) => void;
  onOpenExport: () => void;
}

export default function BatchManager({
  format,
  items,
  activeBatchIndex,
  onSelectBatchIndex,
  onUpdateItems,
  onOpenExport,
}: BatchManagerProps) {
  const [importTab, setImportTab] = useState<ImportModeTab>('paste');
  const [pasteText, setPasteText] = useState('');
  const [parseCsvPairs, setParseCsvPairs] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parsedTable, setParsedTable] = useState<ParsedTableData | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [valueColIdx, setValueColIdx] = useState(0);
  const [labelColIdx, setLabelColIdx] = useState<number>(-1);
  const [filenameColIdx, setFilenameColIdx] = useState<number>(-1);

  const [seqPrefix, setSeqPrefix] = useState('SKU-');
  const [seqStart, setSeqStart] = useState(1001);
  const [seqStep, setSeqStep] = useState(1);
  const [seqCount, setSeqCount] = useState(12);
  const [seqPad, setSeqPad] = useState(5);
  const [seqSuffix, setSeqSuffix] = useState('');
  const [seqLabelPrefix, setSeqLabelPrefix] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<QueueFilter>('all');

  const formatSpec = FORMAT_MAP[format];
  const validCount = items.filter((i) => i.valid).length;
  const invalidCount = items.length - validCount;
  const fixableCount = items.filter(
    (i) => !i.valid && Boolean(tryAutoFixValue(format, i.value))
  ).length;

  const handleLoadSampleBatch = () => {
    const sampleItems = formatSpec.sampleBatch.map((val, idx) =>
      createBatchItem(val, format, `${formatSpec.shortName} #${idx + 1}`)
    );
    onUpdateItems(sampleItems);
    onSelectBatchIndex(0);
    setStatusFilter('all');
  };

  const handleImportPaste = (replace: boolean) => {
    const parsed = parsePlainList(pasteText, format, parseCsvPairs);
    if (parsed.length === 0) return;
    const next = replace ? parsed : [...items, ...parsed];
    onUpdateItems(next);
    if (replace) {
      onSelectBatchIndex(0);
      setStatusFilter('all');
    }
    setPasteText('');
  };

  const processSelectedFile = async (file: File) => {
    setFileError(null);
    try {
      const parsed = await parseSpreadsheetOrJsonFile(file);
      if (parsed.rows.length === 0) {
        setFileError('The uploaded file contains no readable rows.');
        return;
      }
      setParsedTable(parsed);
      setHasHeader(parsed.rows.length > 1);
      setValueColIdx(0);
      setLabelColIdx(parsed.rows[0].length > 1 ? 1 : -1);
      setFilenameColIdx(parsed.rows[0].length > 2 ? 2 : -1);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to parse file.');
    }
  };

  const handleApplyMappedFile = (replace: boolean) => {
    if (!parsedTable) return;
    const mapped = mapTableToBatchItems(
      parsedTable.rows,
      hasHeader,
      valueColIdx,
      labelColIdx >= 0 ? labelColIdx : null,
      filenameColIdx >= 0 ? filenameColIdx : null,
      format
    );
    if (mapped.length === 0) {
      setFileError('No non-empty values found in the selected Value column.');
      return;
    }
    const next = replace ? mapped : [...items, ...mapped];
    onUpdateItems(next);
    if (replace) onSelectBatchIndex(0);
    setParsedTable(null);
  };

  const handleGenerateSequence = (replace: boolean) => {
    const generated = generateSequenceBatch(
      {
        prefix: seqPrefix,
        start: seqStart,
        step: seqStep,
        count: seqCount,
        padLength: seqPad,
        suffix: seqSuffix,
        labelPrefix: seqLabelPrefix,
      },
      format
    );
    const next = replace ? generated : [...items, ...generated];
    onUpdateItems(next);
    if (replace) onSelectBatchIndex(0);
  };

  const handleAddEmptyRow = () => {
    const nextItem = createBatchItem(formatSpec.sampleValue, format);
    const next = [...items, nextItem];
    onUpdateItems(next);
    onSelectBatchIndex(next.length - 1);
  };

  const handleUpdateRow = (
    id: string,
    field: 'value' | 'displayText',
    newVal: string
  ) => {
    const next = items.map((item) => {
      if (item.id !== id) return item;
      if (field === 'value') {
        const updated = createBatchItem(
          newVal,
          format,
          item.displayText,
          item.filename
        );
        return { ...updated, id: item.id };
      }
      return { ...item, displayText: newVal || undefined };
    });
    onUpdateItems(next);
  };

  const handleRemoveRow = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    onUpdateItems(next);
    if (activeBatchIndex >= next.length) {
      onSelectBatchIndex(Math.max(0, next.length - 1));
    }
  };

  const handleAutoFixQueue = () => {
    const next = items.map((item) => {
      if (item.valid) return item;
      const fixed = tryAutoFixValue(format, item.value);
      if (!fixed) return item;
      const updated = createBatchItem(fixed, format, item.displayText, item.filename);
      return { ...updated, id: item.id };
    });
    onUpdateItems(next);
  };

  const handleRemoveInvalidRows = () => {
    const next = items.filter((item) => item.valid);
    onUpdateItems(next);
    onSelectBatchIndex(0);
    if (statusFilter === 'invalid') {
      setStatusFilter('all');
    }
  };

  const filteredItems = items
    .map((item, idx) => ({ item, originalIndex: idx }))
    .filter(({ item }) => {
      if (statusFilter === 'valid' && !item.valid) return false;
      if (statusFilter === 'invalid' && item.valid) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.value.toLowerCase().includes(q) ||
          (item.displayText?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });

  const seqPreviewStart = `${seqPrefix}${
    seqPad > 0 ? String(seqStart).padStart(seqPad, '0') : seqStart
  }${seqSuffix}`;
  const seqEndNum = seqStart + (Math.max(1, seqCount) - 1) * seqStep;
  const seqPreviewEnd = `${seqPrefix}${
    seqPad > 0 ? String(seqEndNum).padStart(seqPad, '0') : seqEndNum
  }${seqSuffix}`;

  const columnCount = parsedTable?.rows[0]?.length || 0;

  return (
    <section
      id="bulk-import-section"
      className="studio-card rounded-2xl overflow-hidden"
    >
      {/* Section Header */}
      <div className="px-6 py-4 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Bulk Data Import & Batch Queue
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Import CSV, TSV, JSON, pasted lists, or auto-numbered sequences for batch
            image and PDF export
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLoadSampleBatch}
            className="studio-btn-secondary px-3 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            Load Sample Batch
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            disabled={validCount === 0}
            className="studio-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-lg cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export {validCount} Valid Labels</span>
          </button>
        </div>
      </div>

      {/* Two-Column Split: Left Import Builder, Right Queue Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Import Controls */}
        <div className="lg:col-span-5 p-5 space-y-4">
          <div className="studio-track grid grid-cols-3 gap-1 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setImportTab('paste')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                importTab === 'paste'
                  ? 'studio-thumb text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Paste List</span>
            </button>
            <button
              type="button"
              onClick={() => setImportTab('file')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                importTab === 'file'
                  ? 'studio-thumb text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSV / JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setImportTab('sequence')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-lg transition-all duration-150 cursor-pointer ${
                importTab === 'sequence'
                  ? 'studio-thumb text-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Hash className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sequence</span>
            </button>
          </div>

          {importTab === 'paste' && (
            <div className="space-y-3">
              <textarea
                rows={6}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Paste one value per line, or value,label pairs:\n${formatSpec.sampleBatch.slice(0, 3).map((v, i) => `${v},Item #${i + 1}`).join('\n')}`}
                className="w-full p-3 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={parseCsvPairs}
                  onChange={(e) => setParseCsvPairs(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                <span>Parse comma-separated columns (value, label, filename)</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => handleImportPaste(false)}
                  className="py-2 px-3 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                >
                  Append to Queue
                </button>
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => handleImportPaste(true)}
                  className="py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                >
                  Replace Queue
                </button>
              </div>
            </div>
          )}

          {importTab === 'file' && (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processSelectedFile(file);
                }}
                className={`border border-dashed rounded-lg p-6 text-center transition-colors ${
                  dragOver
                    ? 'border-brand-500 bg-brand-50/70'
                    : 'border-slate-300 bg-slate-50/60'
                }`}
              >
                <Upload
                  className="w-6 h-6 text-slate-400 mx-auto mb-2"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium text-slate-700">
                  Drop a CSV, TSV, TXT, or JSON file here
                </p>
                <p className="text-xs text-slate-500 mt-1 mb-3">
                  Supports multi-column spreadsheets with custom label mapping
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processSelectedFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  Browse File
                </button>
              </div>

              {fileError && (
                <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{fileError}</span>
                </div>
              )}

              {parsedTable && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 truncate">
                      {parsedTable.fileName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {parsedTable.rows.length} rows
                    </span>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasHeader}
                      onChange={(e) => setHasHeader(e.target.checked)}
                      className="rounded border-slate-300 text-brand-600"
                    />
                    <span>First row contains column headers</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Data Column
                      </label>
                      <select
                        value={valueColIdx}
                        onChange={(e) => setValueColIdx(Number(e.target.value))}
                        className="w-full h-8 px-2 text-xs bg-white border border-slate-300 rounded"
                      >
                        {Array.from({ length: columnCount }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            {hasHeader
                              ? parsedTable.rows[0][idx] || `Col ${idx + 1}`
                              : `Column ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Display Label
                      </label>
                      <select
                        value={labelColIdx}
                        onChange={(e) => setLabelColIdx(Number(e.target.value))}
                        className="w-full h-8 px-2 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value={-1}>Same as data</option>
                        {Array.from({ length: columnCount }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            {hasHeader
                              ? parsedTable.rows[0][idx] || `Col ${idx + 1}`
                              : `Column ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        Filename
                      </label>
                      <select
                        value={filenameColIdx}
                        onChange={(e) => setFilenameColIdx(Number(e.target.value))}
                        className="w-full h-8 px-2 text-xs bg-white border border-slate-300 rounded"
                      >
                        <option value={-1}>Auto from value</option>
                        {Array.from({ length: columnCount }).map((_, idx) => (
                          <option key={idx} value={idx}>
                            {hasHeader
                              ? parsedTable.rows[0][idx] || `Col ${idx + 1}`
                              : `Column ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleApplyMappedFile(false)}
                      className="py-1.5 px-3 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                    >
                      Append Rows
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyMappedFile(true)}
                      className="py-1.5 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                    >
                      Replace Queue
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {importTab === 'sequence' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Prefix
                  </label>
                  <input
                    type="text"
                    value={seqPrefix}
                    onChange={(e) => setSeqPrefix(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Suffix
                  </label>
                  <input
                    type="text"
                    value={seqSuffix}
                    onChange={(e) => setSeqSuffix(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Start Number
                  </label>
                  <input
                    type="number"
                    value={seqStart}
                    onChange={(e) => setSeqStart(Number(e.target.value) || 0)}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Quantity (max 500)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={seqCount}
                    onChange={(e) =>
                      setSeqCount(
                        Math.max(1, Math.min(500, Number(e.target.value) || 1))
                      )
                    }
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Step Increment
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={seqStep}
                    onChange={(e) =>
                      setSeqStep(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Zero-Pad Digits
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={14}
                    value={seqPad}
                    onChange={(e) =>
                      setSeqPad(
                        Math.max(0, Math.min(14, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Display Label Prefix (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lot #"
                  value={seqLabelPrefix}
                  onChange={(e) => setSeqLabelPrefix(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-600">
                Range: {seqPreviewStart} → {seqPreviewEnd}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateSequence(false)}
                  className="py-2 px-3 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Append Series
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateSequence(true)}
                  className="py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Replace Queue
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Batch Queue Data Grid */}
        <div className="lg:col-span-7 flex flex-col">
          {/* Queue Toolbar */}
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
              <div className="relative flex-1 max-w-xs">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter queue..."
                  className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
              <div className="studio-track flex items-center gap-0.5 p-0.5 rounded-lg">
                {(
                  [
                    { id: 'all', label: `All (${items.length})` },
                    { id: 'valid', label: `Valid (${validCount})` },
                    { id: 'invalid', label: `Errors (${invalidCount})` },
                  ] as { id: QueueFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-all duration-150 cursor-pointer ${
                      statusFilter === f.id
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAddEmptyRow}
                className="studio-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Row</span>
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateItems([]);
                    onSelectBatchIndex(0);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {invalidCount > 0 && (
            <div className="px-5 py-2.5 border-b border-amber-200 bg-amber-50/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-900 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  <strong className="font-semibold">{invalidCount}</strong>{' '}
                  {invalidCount === 1 ? 'item does' : 'items do'} not match{' '}
                  <strong className="font-semibold">{formatSpec.shortName}</strong>{' '}
                  ({formatSpec.characterRule})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {fixableCount > 0 && (
                  <button
                    type="button"
                    onClick={handleAutoFixQueue}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-md cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" aria-hidden="true" />
                    <span>Auto-Fix ({fixableCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRemoveInvalidRows}
                  className="px-2.5 py-1 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                >
                  Remove Invalid
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleBatch}
                  className="px-2.5 py-1 text-xs font-medium text-brand-700 bg-white hover:bg-brand-50 border border-brand-200 rounded-md cursor-pointer"
                >
                  Load {formatSpec.shortName} Samples
                </button>
              </div>
            </div>
          )}

          {/* Table or Empty State */}
          {items.length === 0 ? (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No batch items queued yet
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Paste a list of SKUs or URLs, upload a CSV/JSON spreadsheet, or
                generate a numbered sequence on the left.
              </p>
              <button
                type="button"
                onClick={handleLoadSampleBatch}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Load Sample {formatSpec.shortName} Batch
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                  <tr className="text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3 w-12 text-right">#</th>
                    <th className="py-2.5 px-3">Encoded Data</th>
                    <th className="py-2.5 px-3">Display Label</th>
                    <th className="py-2.5 px-3 w-40">Validation</th>
                    <th className="py-2.5 px-3 w-20 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filteredItems.map(({ item, originalIndex }) => {
                    const isSelected = originalIndex === activeBatchIndex;
                    return (
                      <tr
                        key={item.id}
                        className={`h-10 transition-colors ${
                          isSelected ? 'bg-brand-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-1.5 font-mono tabular-nums text-slate-500 text-right">
                          {String(originalIndex + 1).padStart(2, '0')}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="text"
                            value={item.value}
                            onChange={(e) =>
                              handleUpdateRow(item.id, 'value', e.target.value)
                            }
                            aria-label={`Row ${originalIndex + 1} encoded data`}
                            className="w-full min-w-[140px] h-7 px-2 font-mono text-xs bg-white/80 border border-transparent hover:border-slate-300 focus:border-brand-600 focus:bg-white rounded focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="text"
                            value={item.displayText || ''}
                            placeholder="Same as data"
                            onChange={(e) =>
                              handleUpdateRow(
                                item.id,
                                'displayText',
                                e.target.value
                              )
                            }
                            aria-label={`Row ${originalIndex + 1} display label`}
                            className="w-full min-w-[110px] h-7 px-2 text-xs bg-white/80 border border-transparent hover:border-slate-300 focus:border-brand-600 focus:bg-white rounded focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-1.5">
                          {item.valid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Valid</span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-red-700 font-medium"
                              title={item.error}
                            >
                              <AlertCircle
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate max-w-[125px]">
                                {item.error}
                              </span>
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-1.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectBatchIndex(originalIndex)}
                            className={`p-1 rounded transition-colors cursor-pointer mr-1 ${
                              isSelected
                                ? 'text-brand-700 bg-brand-100'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                            title="Preview this row"
                            aria-label={`Preview row ${originalIndex + 1}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(item.id)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Remove row"
                            aria-label={`Remove row ${originalIndex + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
