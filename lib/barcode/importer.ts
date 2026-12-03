import Papa from 'papaparse';
import { validateBarcodeInput } from './formats';
import { BarcodeFormat, BatchItem } from './types';

export interface ParsedTableData {
  fileName: string;
  rows: string[][];
  detectedHeaders: string[];
}

export function createBatchItem(
  value: string,
  format: BarcodeFormat,
  displayText?: string,
  filename?: string
): BatchItem {
  const validation = validateBarcodeInput(format, value);
  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    value: value.trim(),
    displayText: displayText?.trim() || undefined,
    filename: filename?.trim() || undefined,
    valid: validation.valid,
    error: validation.error,
  };
}

export function revalidateBatchItems(
  items: BatchItem[],
  format: BarcodeFormat
): BatchItem[] {
  return items.map((item) => {
    const validation = validateBarcodeInput(format, item.value);
    return {
      ...item,
      valid: validation.valid,
      error: validation.error,
    };
  });
}

export function parsePlainList(
  rawText: string,
  format: BarcodeFormat,
  parseCsvPairs: boolean
): BatchItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  if (parseCsvPairs) {
    const parsed = Papa.parse<string[]>(lines.join('\n'), {
      skipEmptyLines: true,
    });
    return parsed.data
      .filter((row) => row.length > 0 && row[0]?.trim())
      .map((row) =>
        createBatchItem(row[0].trim(), format, row[1]?.trim(), row[2]?.trim())
      );
  }

  return lines.map((line) => createBatchItem(line, format));
}

export async function parseSpreadsheetOrJsonFile(
  file: File
): Promise<ParsedTableData> {
  const text = await file.text();
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const json = JSON.parse(text);
    if (Array.isArray(json)) {
      if (json.length === 0) {
        return { fileName: file.name, rows: [], detectedHeaders: [] };
      }
      if (typeof json[0] === 'string' || typeof json[0] === 'number') {
        const rows = json.map((item) => [String(item)]);
        return {
          fileName: file.name,
          rows: [['value'], ...rows],
          detectedHeaders: ['value'],
        };
      }
      if (typeof json[0] === 'object' && json[0] !== null) {
        const keys = Array.from(
          new Set(json.flatMap((obj) => (obj && typeof obj === 'object' ? Object.keys(obj) : [])))
        );
        const dataRows = json.map((obj) =>
          keys.map((k) => {
            const val = (obj as Record<string, unknown>)[k];
            return val === null || val === undefined ? '' : String(val);
          })
        );
        return {
          fileName: file.name,
          rows: [keys, ...dataRows],
          detectedHeaders: keys,
        };
      }
    }
    throw new Error('JSON must be an array of strings or objects.');
  }

  const result = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    throw new Error(result.errors[0].message || 'Could not parse file.');
  }

  const rows = result.data.map((r) => r.map((cell) => String(cell ?? '').trim()));
  const detectedHeaders = rows.length > 0 ? rows[0] : [];
  return {
    fileName: file.name,
    rows,
    detectedHeaders,
  };
}

export function mapTableToBatchItems(
  rows: string[][],
  hasHeader: boolean,
  valueColIdx: number,
  labelColIdx: number | null,
  filenameColIdx: number | null,
  format: BarcodeFormat
): BatchItem[] {
  const startIdx = hasHeader ? 1 : 0;
  const items: BatchItem[] = [];

  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    const value = row[valueColIdx]?.trim();
    if (!value) continue;
    const displayText =
      labelColIdx !== null && labelColIdx >= 0 ? row[labelColIdx]?.trim() : undefined;
    const filename =
      filenameColIdx !== null && filenameColIdx >= 0
        ? row[filenameColIdx]?.trim()
        : undefined;
    items.push(createBatchItem(value, format, displayText, filename));
  }

  return items;
}

export interface SequenceOptions {
  prefix: string;
  start: number;
  step: number;
  count: number;
  padLength: number;
  suffix: string;
  labelPrefix: string;
}

export function generateSequenceBatch(
  opts: SequenceOptions,
  format: BarcodeFormat
): BatchItem[] {
  const safeCount = Math.max(1, Math.min(500, Math.floor(opts.count)));
  const items: BatchItem[] = [];

  for (let i = 0; i < safeCount; i++) {
    const num = opts.start + i * opts.step;
    const numStr =
      opts.padLength > 0
        ? String(num).padStart(opts.padLength, '0')
        : String(num);
    const value = `${opts.prefix}${numStr}${opts.suffix}`;
    const displayText = opts.labelPrefix
      ? `${opts.labelPrefix}${numStr}`
      : undefined;
    items.push(createBatchItem(value, format, displayText));
  }

  return items;
}
