export type BarcodeFormat =
  | 'qrcode'
  | 'datamatrix'
  | 'pdf417'
  | 'azteccode'
  | 'code128'
  | 'code39'
  | 'code93'
  | 'ean13'
  | 'ean8'
  | 'upca'
  | 'upce'
  | 'itf14'
  | 'interleaved2of5'
  | 'rationalizedCodabar'
  | 'msi';

export type FormatCategory = '2D' | '1D';

export type DimensionUnit = 'in' | 'mm' | 'cm';

export type TextPlacement = 'below' | 'above' | 'left' | 'right' | 'hidden';

export type TextAlignment = 'left' | 'center' | 'right';

export type LabelFontId =
  | 'jetbrains'
  | 'ibmplex'
  | 'jakarta'
  | 'dmsans'
  | 'oswald'
  | 'lora'
  | 'helvetica'
  | 'courier';

export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';
export type QrModuleStyle = 'square' | 'rounded' | 'dots';
export type QrEyeStyle = 'square' | 'rounded' | 'circle';

export interface LabelConfig {
  format: BarcodeFormat;
  // Physical dimensions in current unit
  width: number;
  height: number;
  unit: DimensionUnit;
  lockAspect: boolean;
  dpi: number;
  padding: number; // quiet zone in current unit

  // Text & Typography
  textPlacement: TextPlacement;
  customDisplayText: string; // overrides encoded data when non-empty in single mode
  textPrefix: string;
  textSuffix: string;
  secondaryCaption: string; // optional top/sub caption (e.g. product title or SKU)
  fontId: LabelFontId;
  fontSizePt: number;
  fontWeight: '400' | '700';
  letterSpacingEm: number;
  textAlign: TextAlignment;
  textGapMm: number;
  textColor: string;
  matchForegroundText: boolean;

  // Colors & Card Styling
  foregroundColor: string;
  backgroundColor: string;
  transparentBg: boolean;
  showBorder: boolean;
  borderWidthPt: number;
  borderColor: string;
  cornerRadiusMm: number;

  // Format-specific customizations
  qrEcc: QrErrorCorrection;
  qrModuleStyle: QrModuleStyle;
  qrEyeStyle: QrEyeStyle;
  qrCustomEyeColor: boolean;
  qrEyeColor: string;

  // 1D Barcode specific
  barHeightRatio: number; // 0.3 to 1.0 of available code area
  includeCheckDigit: boolean;
}

export interface BatchItem {
  id: string;
  value: string;
  displayText?: string;
  caption?: string;
  filename?: string;
  valid: boolean;
  error?: string;
}

export type BatchExportImageFormat = 'png' | 'svg' | 'jpg';

export type PdfPageSize = 'letter' | 'a4' | 'a5';
export type PdfOrientation = 'portrait' | 'landscape';
export type PdfLayoutMode = 'per-label' | 'sheet-grid';

export interface PdfExportOptions {
  layoutMode: PdfLayoutMode;
  pageSize: PdfPageSize;
  orientation: PdfOrientation;
  marginMm: number;
  gapXMm: number;
  gapYMm: number;
  autoColumns: boolean;
  columns: number;
  rows: number;
  showCropMarks: boolean;
  showSheetHeader: boolean;
  sheetHeaderTitle: string;
}

export type PresetGroup = 'shipping' | 'retail' | 'qr';

export interface DimensionPreset {
  id: string;
  name: string;
  shortTitle: string;
  description: string;
  width: number;
  height: number;
  unit: DimensionUnit;
  defaultPadding: number;
  recommendedCategory: FormatCategory | 'any';
  presetGroup: PresetGroup;
  popular?: boolean;
}

export type QrPayloadType = 'raw' | 'wifi' | 'vcard' | 'email';
