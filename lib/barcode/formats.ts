import { BarcodeFormat, FormatCategory, LabelFontId } from './types';

export interface FormatSpec {
  id: BarcodeFormat;
  name: string;
  shortName: string;
  category: FormatCategory;
  description: string;
  characterRule: string;
  sampleValue: string;
  sampleBatch: string[];
  defaultSizeIn: { width: number; height: number };
  supportsQrStyling?: boolean;
  supportsCheckDigit?: boolean;
}

export const BARCODE_FORMATS: FormatSpec[] = [
  {
    id: 'qrcode',
    name: 'QR Code',
    shortName: 'QR',
    category: '2D',
    description: 'High-capacity 2D matrix for URLs, Wi-Fi, vCards, and product tracking.',
    characterRule: 'Any UTF-8 text, URLs, or structured payloads up to 2,953 bytes.',
    sampleValue: 'https://labelpress.studio/sku/LP-4092',
    sampleBatch: [
      'https://labelpress.studio/asset/A-1001',
      'https://labelpress.studio/asset/A-1002',
      'https://labelpress.studio/asset/A-1003',
      'https://labelpress.studio/asset/A-1004',
      'https://labelpress.studio/asset/A-1005',
      'https://labelpress.studio/asset/A-1006',
    ],
    defaultSizeIn: { width: 1.5, height: 1.75 },
    supportsQrStyling: true,
  },
  {
    id: 'datamatrix',
    name: 'Data Matrix',
    shortName: 'DataMatrix',
    category: '2D',
    description: 'Compact ISO/IEC 16022 2D matrix used in electronics, aerospace, and pharma.',
    characterRule: 'ASCII & binary data; compact footprint for small hardware parts.',
    sampleValue: 'DM-2026-884920-REV2',
    sampleBatch: ['DM-2026-00101', 'DM-2026-00102', 'DM-2026-00103', 'DM-2026-00104'],
    defaultSizeIn: { width: 1.5, height: 1.75 },
  },
  {
    id: 'azteccode',
    name: 'Aztec Code',
    shortName: 'Aztec',
    category: '2D',
    description: 'Transit and boarding pass 2D matrix with central bullseye finder pattern.',
    characterRule: 'Full ASCII or numeric payloads; resilient without external quiet zone.',
    sampleValue: 'TKT-99402-GATE-B14',
    sampleBatch: ['TKT-99401-B12', 'TKT-99402-B14', 'TKT-99403-A04', 'TKT-99404-C08'],
    defaultSizeIn: { width: 1.5, height: 1.75 },
  },
  {
    id: 'pdf417',
    name: 'PDF417',
    shortName: 'PDF417',
    category: '2D',
    description: 'Stacked linear-2D symbology for shipping manifests, IDs, and compliance.',
    characterRule: 'High-density ASCII & numeric records up to 1,850 characters.',
    sampleValue: 'SHIP-MANIFEST-2026-US-WEST-8821',
    sampleBatch: [
      'MANIFEST-2026-001',
      'MANIFEST-2026-002',
      'MANIFEST-2026-003',
      'MANIFEST-2026-004',
    ],
    defaultSizeIn: { width: 2.5, height: 1.25 },
  },
  {
    id: 'code128',
    name: 'Code 128',
    shortName: 'Code 128',
    category: '1D',
    description: 'High-density alphanumeric 1D standard for logistics, SKUs, and warehousing.',
    characterRule: 'Full ASCII (0–127) with automatic A/B/C mode compression.',
    sampleValue: 'SKU-4092-BLK-M',
    sampleBatch: [
      'SKU-4092-BLK-S',
      'SKU-4092-BLK-M',
      'SKU-4092-BLK-L',
      'SKU-4092-NVY-S',
      'SKU-4092-NVY-M',
      'SKU-4092-NVY-L',
    ],
    defaultSizeIn: { width: 2.0, height: 1.0 },
  },
  {
    id: 'ean13',
    name: 'EAN-13',
    shortName: 'EAN-13',
    category: '1D',
    description: 'Global retail point-of-sale barcode standard (12 digits + check digit).',
    characterRule: 'Exactly 12 digits (check digit auto-computed) or 13 valid digits.',
    sampleValue: '5901234123457',
    sampleBatch: ['5901234123457', '4006381333931', '9780201379624', '8901030701122'],
    defaultSizeIn: { width: 2.0, height: 1.1 },
  },
  {
    id: 'ean8',
    name: 'EAN-8',
    shortName: 'EAN-8',
    category: '1D',
    description: 'Compact retail barcode for small consumer packaging.',
    characterRule: 'Exactly 7 digits (check digit auto-computed) or 8 valid digits.',
    sampleValue: '96385074',
    sampleBatch: ['96385074', '73513537', '55123457', '42102489'],
    defaultSizeIn: { width: 1.5, height: 1.0 },
  },
  {
    id: 'upca',
    name: 'UPC-A',
    shortName: 'UPC-A',
    category: '1D',
    description: 'North American retail point-of-sale standard (11 digits + check digit).',
    characterRule: 'Exactly 11 digits (check digit auto-computed) or 12 valid digits.',
    sampleValue: '036000291452',
    sampleBatch: ['036000291452', '012345678905', '042100005264', '725272730706'],
    defaultSizeIn: { width: 2.0, height: 1.1 },
  },
  {
    id: 'upce',
    name: 'UPC-E',
    shortName: 'UPC-E',
    category: '1D',
    description: 'Zero-suppressed compact UPC for narrow retail items.',
    characterRule: '7 or 8 digits starting with 0 or 1.',
    sampleValue: '04252614',
    sampleBatch: ['04252614', '01234565', '06543217', '09876547'],
    defaultSizeIn: { width: 1.4, height: 1.0 },
  },
  {
    id: 'code39',
    name: 'Code 39',
    shortName: 'Code 39',
    category: '1D',
    description: 'Industrial, automotive, and defense asset tagging standard.',
    characterRule: 'Uppercase A–Z, 0–9, space, and - . $ / + %',
    sampleValue: 'ASSET-9042',
    sampleBatch: ['ASSET-9041', 'ASSET-9042', 'ASSET-9043', 'ASSET-9044'],
    defaultSizeIn: { width: 2.25, height: 1.0 },
    supportsCheckDigit: true,
  },
  {
    id: 'code93',
    name: 'Code 93',
    shortName: 'Code 93',
    category: '1D',
    description: 'Higher-density successor to Code 39 used in postal and logistics sorting.',
    characterRule: 'Uppercase A–Z, 0–9, space, and - . $ / + %',
    sampleValue: 'RACK-B12-09',
    sampleBatch: ['RACK-B12-01', 'RACK-B12-02', 'RACK-B12-03', 'RACK-B12-04'],
    defaultSizeIn: { width: 2.0, height: 1.0 },
  },
  {
    id: 'itf14',
    name: 'ITF-14',
    shortName: 'ITF-14',
    category: '1D',
    description: 'GS1 outer carton and pallet shipping barcode with bearer frame.',
    characterRule: '13 or 14 digits (auto check-digit on 13 digits).',
    sampleValue: '10012345678902',
    sampleBatch: ['10012345678902', '20012345678909', '30012345678906', '40012345678903'],
    defaultSizeIn: { width: 2.5, height: 1.1 },
  },
  {
    id: 'interleaved2of5',
    name: 'Interleaved 2 of 5',
    shortName: 'ITF',
    category: '1D',
    description: 'Numeric-only high-density barcode for distribution cartons and film.',
    characterRule: 'Even number of digits (0–9).',
    sampleValue: '1234567890',
    sampleBatch: ['1234567890', '2234567890', '3234567890', '4234567890'],
    defaultSizeIn: { width: 2.0, height: 1.0 },
    supportsCheckDigit: true,
  },
  {
    id: 'rationalizedCodabar',
    name: 'Codabar',
    shortName: 'Codabar',
    category: '1D',
    description: 'Classic library, blood bank, and courier airbill barcode.',
    characterRule: 'Digits 0–9 and - $ : / . + wrapped in A–D start/stop characters.',
    sampleValue: 'A12345678B',
    sampleBatch: ['A12345678B', 'A12345679B', 'A12345680B', 'A12345681B'],
    defaultSizeIn: { width: 2.0, height: 1.0 },
  },
  {
    id: 'msi',
    name: 'MSI Plessey',
    shortName: 'MSI',
    category: '1D',
    description: 'Numeric shelf-edge inventory barcode for retail warehouses.',
    characterRule: 'Numeric digits 0–9 only.',
    sampleValue: '48291042',
    sampleBatch: ['48291041', '48291042', '48291043', '48291044'],
    defaultSizeIn: { width: 2.0, height: 1.0 },
    supportsCheckDigit: true,
  },
];

export const FORMAT_MAP: Record<BarcodeFormat, FormatSpec> = BARCODE_FORMATS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BarcodeFormat, FormatSpec>
);

export interface FontOption {
  id: LabelFontId;
  label: string;
  category: string;
  cssVar?: string;
  svgFallback: string;
}

export const LABEL_FONTS: FontOption[] = [
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    category: 'Monospace',
    cssVar: '--font-jetbrains',
    svgFallback: "'JetBrains Mono', ui-monospace, 'Courier New', monospace",
  },
  {
    id: 'ibmplex',
    label: 'IBM Plex Mono',
    category: 'Monospace',
    cssVar: '--font-ibm-plex',
    svgFallback: "'IBM Plex Mono', ui-monospace, 'Courier New', monospace",
  },
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    category: 'Geometric Sans',
    cssVar: '--font-jakarta',
    svgFallback: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif",
  },
  {
    id: 'dmsans',
    label: 'DM Sans',
    category: 'Clean Sans',
    cssVar: '--font-dm-sans',
    svgFallback: "'DM Sans', Arial, Helvetica, sans-serif",
  },
  {
    id: 'oswald',
    label: 'Oswald Condensed',
    category: 'Condensed',
    cssVar: '--font-oswald',
    svgFallback: "'Oswald', 'Arial Narrow', Arial, sans-serif",
  },
  {
    id: 'lora',
    label: 'Lora Serif',
    category: 'Editorial Serif',
    cssVar: '--font-lora',
    svgFallback: "'Lora', Georgia, 'Times New Roman', serif",
  },
  {
    id: 'helvetica',
    label: 'Helvetica / Arial',
    category: 'System Sans',
    svgFallback: "Helvetica, Arial, sans-serif",
  },
  {
    id: 'courier',
    label: 'Courier Print',
    category: 'System Mono',
    svgFallback: "'Courier New', Courier, monospace",
  },
];

export const FONT_MAP: Record<LabelFontId, FontOption> = LABEL_FONTS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<LabelFontId, FontOption>
);

export function resolveFontFamilyForCanvas(fontId: LabelFontId): string {
  const font = FONT_MAP[fontId] || FONT_MAP.jetbrains;
  if (typeof window !== 'undefined' && font.cssVar) {
    const resolved = getComputedStyle(document.documentElement)
      .getPropertyValue(font.cssVar)
      .trim();
    if (resolved) {
      return `${resolved}, ${font.svgFallback}`;
    }
  }
  return font.svgFallback;
}

export function resolveFontFamilyForCss(fontId: LabelFontId): string {
  const font = FONT_MAP[fontId] || FONT_MAP.jetbrains;
  return font.cssVar ? `var(${font.cssVar}), ${font.svgFallback}` : font.svgFallback;
}

export async function ensureLabelFontLoaded(
  fontId: LabelFontId,
  weight: '400' | '600' | '700' = '700',
  includeCaptionWeight = false
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const family = resolveFontFamilyForCanvas(fontId);
  try {
    const tasks: Promise<FontFace[]>[] = [
      document.fonts.load(`${weight} 16px ${family}`),
    ];
    if (includeCaptionWeight && weight !== '600') {
      tasks.push(document.fonts.load(`600 12px ${family}`));
    }
    await Promise.all(tasks);
    await document.fonts.ready;
  } catch {
    // Ignore font loading errors; fallback font will render safely
  }
}

function expandUpceToUpcaBody(sevenDigits: string): string {
  const [n, d1, d2, d3, d4, d5, d6] = sevenDigits;
  if (d6 === '0' || d6 === '1' || d6 === '2') {
    return `${n}${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  }
  if (d6 === '3') {
    return `${n}${d1}${d2}${d3}00000${d4}${d5}`;
  }
  if (d6 === '4') {
    return `${n}${d1}${d2}${d3}${d4}00000${d5}`;
  }
  return `${n}${d1}${d2}${d3}${d4}${d5}0000${d6}`;
}

export function normalizeValueForFormat(format: BarcodeFormat, raw: string): string {
  const value = raw.trim();
  if (!value) return value;
  if (format === 'ean13' && /^\d{12}$/.test(value)) {
    return value + computeEanCheckDigit(value);
  }
  if (format === 'ean8' && /^\d{7}$/.test(value)) {
    return value + computeEanCheckDigit(value);
  }
  if (format === 'upca' && /^\d{11}$/.test(value)) {
    return value + computeEanCheckDigit(value);
  }
  if (format === 'upce' && /^[01]\d{6}$/.test(value)) {
    return value + computeEanCheckDigit(expandUpceToUpcaBody(value));
  }
  if (format === 'itf14' && /^\d{13}$/.test(value)) {
    return value + computeEanCheckDigit(value);
  }
  if (format === 'rationalizedCodabar' && /^[A-Da-d].+[A-Da-d]$/.test(value)) {
    return (
      value[0].toUpperCase() +
      value.slice(1, -1) +
      value[value.length - 1].toUpperCase()
    );
  }
  return value;
}

function computeEanCheckDigit(digits: string): string {
  let sum = 0;
  const len = digits.length;
  for (let i = 0; i < len; i++) {
    const n = Number(digits[len - 1 - i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  return String((10 - (sum % 10)) % 10);
}

export function validateBarcodeInput(
  format: BarcodeFormat,
  rawValue: string
): { valid: boolean; error?: string; normalized: string } {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { valid: false, error: 'Value cannot be empty', normalized: '' };
  }

  const normalized = normalizeValueForFormat(format, trimmed);

  switch (format) {
    case 'ean13':
      if (!/^\d{12,13}$/.test(trimmed)) {
        return { valid: false, error: 'Requires 12 or 13 numeric digits', normalized };
      }
      if (trimmed.length === 13) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 12));
        if (trimmed[12] !== expected) {
          return {
            valid: false,
            error: `Invalid check digit (expected ${expected})`,
            normalized,
          };
        }
      }
      return { valid: true, normalized };
    case 'ean8':
      if (!/^\d{7,8}$/.test(trimmed)) {
        return { valid: false, error: 'Requires 7 or 8 numeric digits', normalized };
      }
      if (trimmed.length === 8) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 7));
        if (trimmed[7] !== expected) {
          return {
            valid: false,
            error: `Invalid check digit (expected ${expected})`,
            normalized,
          };
        }
      }
      return { valid: true, normalized };
    case 'upca':
      if (!/^\d{11,12}$/.test(trimmed)) {
        return { valid: false, error: 'Requires 11 or 12 numeric digits', normalized };
      }
      if (trimmed.length === 12) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 11));
        if (trimmed[11] !== expected) {
          return {
            valid: false,
            error: `Invalid check digit (expected ${expected})`,
            normalized,
          };
        }
      }
      return { valid: true, normalized };
    case 'upce':
      if (!/^[01]\d{6,7}$/.test(trimmed)) {
        return { valid: false, error: 'Requires 7–8 digits starting with 0 or 1', normalized };
      }
      if (trimmed.length === 8) {
        const expected = computeEanCheckDigit(expandUpceToUpcaBody(trimmed.slice(0, 7)));
        if (trimmed[7] !== expected) {
          return {
            valid: false,
            error: `Invalid check digit (expected ${expected})`,
            normalized,
          };
        }
      }
      return { valid: true, normalized };
    case 'itf14':
      if (!/^\d{13,14}$/.test(trimmed)) {
        return { valid: false, error: 'Requires 13 or 14 numeric digits', normalized };
      }
      if (trimmed.length === 14) {
        const expected = computeEanCheckDigit(trimmed.slice(0, 13));
        if (trimmed[13] !== expected) {
          return {
            valid: false,
            error: `Invalid check digit (expected ${expected})`,
            normalized,
          };
        }
      }
      return { valid: true, normalized };
    case 'interleaved2of5':
      if (!/^\d+$/.test(trimmed) || trimmed.length % 2 !== 0) {
        return { valid: false, error: 'Requires an even count of digits (0–9)', normalized };
      }
      return { valid: true, normalized };
    case 'msi':
      if (!/^\d+$/.test(trimmed)) {
        return { valid: false, error: 'Requires numeric digits (0–9) only', normalized };
      }
      return { valid: true, normalized };
    case 'code39':
    case 'code93':
      if (!/^[0-9A-Z\-. $/+%]+$/.test(trimmed)) {
        const hasLower = /[a-z]/.test(trimmed) && /^[0-9A-Za-z\-. $/+%]+$/.test(trimmed);
        return {
          valid: false,
          error: hasLower
            ? 'Lowercase letters not supported (convert to uppercase A–Z)'
            : 'Allowed: Uppercase A–Z, 0–9, space, - . $ / + %',
          normalized,
        };
      }
      return { valid: true, normalized };
    case 'rationalizedCodabar':
      if (!/^[A-Da-d][0-9\-$:/.+]+[A-Da-d]$/.test(trimmed)) {
        return {
          valid: false,
          error: 'Must start & end with A–D (e.g. A12345B)',
          normalized,
        };
      }
      return { valid: true, normalized };
    case 'qrcode': {
      const byteLength = new TextEncoder().encode(trimmed).length;
      if (byteLength > 2953) {
        return {
          valid: false,
          error: 'Exceeds maximum QR Code capacity (2,953 bytes)',
          normalized,
        };
      }
      return { valid: true, normalized };
    }
    default:
      return { valid: true, normalized };
  }
}

const SAMPLE_VALUE_SET = new Set(BARCODE_FORMATS.map((f) => f.sampleValue));

export function isDefaultSampleValue(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  return trimmed !== '' && SAMPLE_VALUE_SET.has(trimmed);
}

export function isDefaultSampleBatch(items: { value: string }[]): boolean {
  if (items.length === 0) return false;
  return BARCODE_FORMATS.some(
    (f) =>
      f.sampleBatch.length === items.length &&
      f.sampleBatch.every((val, idx) => items[idx]?.value.trim() === val)
  );
}

export function tryAutoFixValue(
  format: BarcodeFormat,
  rawValue: string
): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  if (validateBarcodeInput(format, trimmed).valid) return null;

  if (format === 'code39' || format === 'code93') {
    const upper = trimmed.toUpperCase();
    if (validateBarcodeInput(format, upper).valid) return upper;
  }

  if (format === 'ean13' && /^\d{13}$/.test(trimmed)) {
    const fixed = trimmed.slice(0, 12) + computeEanCheckDigit(trimmed.slice(0, 12));
    return fixed !== trimmed ? fixed : null;
  }

  if (format === 'ean8' && /^\d{8}$/.test(trimmed)) {
    const fixed = trimmed.slice(0, 7) + computeEanCheckDigit(trimmed.slice(0, 7));
    return fixed !== trimmed ? fixed : null;
  }

  if (format === 'upca' && /^\d{12}$/.test(trimmed)) {
    const fixed = trimmed.slice(0, 11) + computeEanCheckDigit(trimmed.slice(0, 11));
    return fixed !== trimmed ? fixed : null;
  }

  if (format === 'upce' && /^[01]\d{7}$/.test(trimmed)) {
    const fixed =
      trimmed.slice(0, 7) +
      computeEanCheckDigit(expandUpceToUpcaBody(trimmed.slice(0, 7)));
    return fixed !== trimmed ? fixed : null;
  }

  if (format === 'itf14' && /^\d{14}$/.test(trimmed)) {
    const fixed = trimmed.slice(0, 13) + computeEanCheckDigit(trimmed.slice(0, 13));
    return fixed !== trimmed ? fixed : null;
  }

  if (format === 'interleaved2of5' && /^\d+$/.test(trimmed) && trimmed.length % 2 === 1) {
    return `0${trimmed}`;
  }

  if (format === 'rationalizedCodabar' && /^[0-9\-$:/.+]+$/.test(trimmed)) {
    return `A${trimmed}B`;
  }

  return null;
}
