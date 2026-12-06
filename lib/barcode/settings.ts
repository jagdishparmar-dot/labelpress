import { BARCODE_FORMATS, LABEL_FONTS } from './formats';
import {
  BarcodeFormat,
  DimensionUnit,
  LabelConfig,
  LabelFontId,
  QrErrorCorrection,
  QrEyeStyle,
  QrModuleStyle,
  TextAlignment,
  TextPlacement,
} from './types';

export const DEFAULT_LABEL_CONFIG: LabelConfig = {
  format: 'code128',
  width: 2.0,
  height: 1.0,
  unit: 'in',
  lockAspect: false,
  dpi: 300,
  padding: 0.1,

  textPlacement: 'below',
  customDisplayText: '',
  textPrefix: '',
  textSuffix: '',
  secondaryCaption: '',
  fontId: 'jetbrains',
  fontSizePt: 10,
  fontWeight: '700',
  letterSpacingEm: 0.04,
  textAlign: 'center',
  textGapMm: 1.5,
  textColor: '#0F172A',
  matchForegroundText: true,

  foregroundColor: '#0F172A',
  backgroundColor: '#FFFFFF',
  transparentBg: false,
  showBorder: false,
  borderWidthPt: 1,
  borderColor: '#CBD5E1',
  cornerRadiusMm: 2,

  qrEcc: 'M',
  qrModuleStyle: 'square',
  qrEyeStyle: 'square',
  qrCustomEyeColor: false,
  qrEyeColor: '#C8340D',

  barHeightRatio: 0.88,
  includeCheckDigit: true,
};

export interface SettingsPresetPayload {
  schema: 'labelpress-settings';
  version: 1;
  exportedAt: string;
  config: LabelConfig;
}

const VALID_FORMATS = new Set<BarcodeFormat>(BARCODE_FORMATS.map((f) => f.id));
const VALID_FONTS = new Set<LabelFontId>(LABEL_FONTS.map((f) => f.id));
const VALID_UNITS = new Set<DimensionUnit>(['in', 'mm', 'cm']);
const VALID_PLACEMENTS = new Set<TextPlacement>([
  'above',
  'below',
  'left',
  'right',
  'hidden',
]);
const VALID_ALIGNS = new Set<TextAlignment>(['left', 'center', 'right']);
const VALID_ECC = new Set<QrErrorCorrection>(['L', 'M', 'Q', 'H']);
const VALID_QR_MODULES = new Set<QrModuleStyle>(['square', 'rounded', 'dots']);
const VALID_QR_EYES = new Set<QrEyeStyle>(['square', 'rounded', 'circle']);

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function safeBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function safeStr(val: unknown, fallback: string, maxLen = 120): string {
  return typeof val === 'string' ? val.slice(0, maxLen) : fallback;
}

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export function exportSettingsJson(config: LabelConfig): void {
  const payload: SettingsPresetPayload = {
    schema: 'labelpress-settings',
    version: 1,
    exportedAt: new Date().toISOString(),
    config,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `labelpress-${config.format}-settings-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function parseAndValidateSettingsJson(rawJsonText: string): LabelConfig {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Settings JSON must be an object.');
  }

  const record = parsed as Record<string, unknown>;
  let rawConfig: Record<string, unknown>;

  if (record.schema === 'labelpress-settings') {
    if (!record.config || typeof record.config !== 'object' || Array.isArray(record.config)) {
      throw new Error('Missing "config" section in LabelPress settings file.');
    }
    rawConfig = record.config as Record<string, unknown>;
  } else if ('format' in record || 'width' in record || 'textPlacement' in record) {
    // Also accept direct LabelConfig JSON objects
    rawConfig = record;
  } else {
    throw new Error('Unrecognized settings file structure.');
  }

  const d = DEFAULT_LABEL_CONFIG;

  const format = VALID_FORMATS.has(rawConfig.format as BarcodeFormat)
    ? (rawConfig.format as BarcodeFormat)
    : d.format;
  const unit = VALID_UNITS.has(rawConfig.unit as DimensionUnit)
    ? (rawConfig.unit as DimensionUnit)
    : d.unit;
  const fontId = VALID_FONTS.has(rawConfig.fontId as LabelFontId)
    ? (rawConfig.fontId as LabelFontId)
    : d.fontId;
  const textPlacement = VALID_PLACEMENTS.has(rawConfig.textPlacement as TextPlacement)
    ? (rawConfig.textPlacement as TextPlacement)
    : d.textPlacement;
  const textAlign = VALID_ALIGNS.has(rawConfig.textAlign as TextAlignment)
    ? (rawConfig.textAlign as TextAlignment)
    : d.textAlign;
  const fontWeight = rawConfig.fontWeight === '400' || rawConfig.fontWeight === '700'
    ? rawConfig.fontWeight
    : d.fontWeight;
  const qrEcc = VALID_ECC.has(rawConfig.qrEcc as QrErrorCorrection)
    ? (rawConfig.qrEcc as QrErrorCorrection)
    : d.qrEcc;
  const qrModuleStyle = VALID_QR_MODULES.has(rawConfig.qrModuleStyle as QrModuleStyle)
    ? (rawConfig.qrModuleStyle as QrModuleStyle)
    : d.qrModuleStyle;
  const qrEyeStyle = VALID_QR_EYES.has(rawConfig.qrEyeStyle as QrEyeStyle)
    ? (rawConfig.qrEyeStyle as QrEyeStyle)
    : d.qrEyeStyle;

  return {
    format,
    unit,
    width: clampNum(rawConfig.width, d.width, 0.1, 1000),
    height: clampNum(rawConfig.height, d.height, 0.1, 1000),
    lockAspect: safeBool(rawConfig.lockAspect, d.lockAspect),
    dpi: clampNum(rawConfig.dpi, d.dpi, 72, 1200),
    padding: clampNum(rawConfig.padding, d.padding, 0, 100),

    textPlacement,
    customDisplayText: safeStr(rawConfig.customDisplayText, d.customDisplayText, 200),
    textPrefix: safeStr(rawConfig.textPrefix, d.textPrefix, 60),
    textSuffix: safeStr(rawConfig.textSuffix, d.textSuffix, 60),
    secondaryCaption: safeStr(rawConfig.secondaryCaption, d.secondaryCaption, 120),
    fontId,
    fontSizePt: clampNum(rawConfig.fontSizePt, d.fontSizePt, 4, 48),
    fontWeight,
    letterSpacingEm: clampNum(rawConfig.letterSpacingEm, d.letterSpacingEm, -0.1, 0.5),
    textAlign,
    textGapMm: clampNum(rawConfig.textGapMm, d.textGapMm, 0, 20),
    textColor: safeHex(rawConfig.textColor, d.textColor),
    matchForegroundText: safeBool(rawConfig.matchForegroundText, d.matchForegroundText),

    foregroundColor: safeHex(rawConfig.foregroundColor, d.foregroundColor),
    backgroundColor: safeHex(rawConfig.backgroundColor, d.backgroundColor),
    transparentBg: safeBool(rawConfig.transparentBg, d.transparentBg),
    showBorder: safeBool(rawConfig.showBorder, d.showBorder),
    borderWidthPt: clampNum(rawConfig.borderWidthPt, d.borderWidthPt, 0.25, 10),
    borderColor: safeHex(rawConfig.borderColor, d.borderColor),
    cornerRadiusMm: clampNum(rawConfig.cornerRadiusMm, d.cornerRadiusMm, 0, 30),

    qrEcc,
    qrModuleStyle,
    qrEyeStyle,
    qrCustomEyeColor: safeBool(rawConfig.qrCustomEyeColor, d.qrCustomEyeColor),
    qrEyeColor: safeHex(rawConfig.qrEyeColor, d.qrEyeColor),

    barHeightRatio: clampNum(rawConfig.barHeightRatio, d.barHeightRatio, 0.25, 1),
    includeCheckDigit: safeBool(rawConfig.includeCheckDigit, d.includeCheckDigit),
  };
}
