import { DimensionPreset, DimensionUnit } from './types';

const MM_PER_INCH = 25.4;
const MM_PER_CM = 10;

export function toMm(value: number, unit: DimensionUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  switch (unit) {
    case 'in':
      return value * MM_PER_INCH;
    case 'cm':
      return value * MM_PER_CM;
    case 'mm':
    default:
      return value;
  }
}

export function fromMm(mm: number, unit: DimensionUnit): number {
  if (!Number.isFinite(mm) || mm < 0) return 0;
  switch (unit) {
    case 'in':
      return mm / MM_PER_INCH;
    case 'cm':
      return mm / MM_PER_CM;
    case 'mm':
    default:
      return mm;
  }
}

export function convertUnit(value: number, from: DimensionUnit, to: DimensionUnit): number {
  if (from === to) return value;
  const converted = fromMm(toMm(value, from), to);
  const precision = to === 'mm' ? 1 : 2;
  return Number(converted.toFixed(precision));
}

export function toInches(value: number, unit: DimensionUnit): number {
  return toMm(value, unit) / MM_PER_INCH;
}

export function toPixels(value: number, unit: DimensionUnit, dpi: number): number {
  return Math.max(1, Math.round(toInches(value, unit) * dpi));
}

export function formatDimValue(value: number, unit: DimensionUnit): string {
  if (unit === 'mm') return value.toFixed(1).replace(/\.0$/, '');
  return value.toFixed(2).replace(/\.00$/, '');
}

export function ptToMm(pt: number): number {
  return (pt * MM_PER_INCH) / 72;
}

export function ptToPx(pt: number, dpi: number): number {
  return (pt * dpi) / 72;
}

export function mmToPx(mm: number, dpi: number): number {
  return (mm / MM_PER_INCH) * dpi;
}

export const UNIT_LABELS: Record<DimensionUnit, string> = {
  in: 'Inches (in)',
  mm: 'Millimeters (mm)',
  cm: 'Centimeters (cm)',
};

export const UNIT_STEP: Record<DimensionUnit, number> = {
  in: 0.125,
  mm: 1,
  cm: 0.1,
};

export const UNIT_MIN: Record<DimensionUnit, number> = {
  in: 0.25,
  mm: 8,
  cm: 0.8,
};

export const UNIT_MAX: Record<DimensionUnit, number> = {
  in: 12,
  mm: 300,
  cm: 30,
};

export const DIMENSION_PRESETS: DimensionPreset[] = [
  {
    id: 'shipping-2x1',
    name: '2 × 1 in Thermal',
    shortTitle: 'Thermal Barcode',
    description: 'Standard Dymo / Zebra SKU label',
    width: 2,
    height: 1,
    unit: 'in',
    defaultPadding: 0.1,
    recommendedCategory: '1D',
    presetGroup: 'shipping',
    popular: true,
  },
  {
    id: 'shipping-4x6',
    name: '4 × 6 in Shipping',
    shortTitle: 'Courier Parcel',
    description: 'UPS / FedEx / USPS waybill',
    width: 4,
    height: 6,
    unit: 'in',
    defaultPadding: 0.25,
    recommendedCategory: 'any',
    presetGroup: 'shipping',
    popular: true,
  },
  {
    id: 'warehouse-4x2',
    name: '4 × 2 in Carton',
    shortTitle: 'Warehouse Carton',
    description: 'Pallet & carton inventory tag',
    width: 4,
    height: 2,
    unit: 'in',
    defaultPadding: 0.18,
    recommendedCategory: '1D',
    presetGroup: 'shipping',
    popular: true,
  },
  {
    id: 'qr-square-15',
    name: '1.5 × 1.5 in QR',
    shortTitle: 'QR Sticker',
    description: 'Square packaging & asset QR',
    width: 1.5,
    height: 1.5,
    unit: 'in',
    defaultPadding: 0.12,
    recommendedCategory: '2D',
    presetGroup: 'qr',
    popular: true,
  },
  {
    id: 'retail-50x25',
    name: '50 × 25 mm Retail',
    shortTitle: 'Retail Shelf SKU',
    description: 'Compact metric shelf & product tag',
    width: 50,
    height: 25,
    unit: 'mm',
    defaultPadding: 2.5,
    recommendedCategory: '1D',
    presetGroup: 'retail',
    popular: true,
  },
  {
    id: 'qr-40x48',
    name: '40 × 48 mm QR+',
    shortTitle: 'QR + Caption',
    description: 'QR code with bottom text margin',
    width: 40,
    height: 48,
    unit: 'mm',
    defaultPadding: 3,
    recommendedCategory: '2D',
    presetGroup: 'qr',
    popular: true,
  },
  {
    id: 'fba-3x1',
    name: '3 × 1 in FBA',
    shortTitle: 'FBA / 30-Up Sheet',
    description: 'Amazon FNSKU & Letter address',
    width: 3,
    height: 1,
    unit: 'in',
    defaultPadding: 0.12,
    recommendedCategory: '1D',
    presetGroup: 'shipping',
  },
  {
    id: 'zebra-225x125',
    name: '2.25 × 1.25 in',
    shortTitle: 'Direct Thermal Roll',
    description: 'Standard Zebra barcode roll',
    width: 2.25,
    height: 1.25,
    unit: 'in',
    defaultPadding: 0.12,
    recommendedCategory: '1D',
    presetGroup: 'shipping',
  },
  {
    id: 'retail-40x20',
    name: '40 × 20 mm Mini',
    shortTitle: 'Apparel / Hang Tag',
    description: 'Narrow retail price & SKU tag',
    width: 40,
    height: 20,
    unit: 'mm',
    defaultPadding: 2,
    recommendedCategory: '1D',
    presetGroup: 'retail',
  },
  {
    id: 'avery-38x21',
    name: '38.1 × 21.2 mm',
    shortTitle: 'A4 65-Up Mini',
    description: 'Small parts, vials & jewelry',
    width: 38.1,
    height: 21.2,
    unit: 'mm',
    defaultPadding: 2,
    recommendedCategory: '1D',
    presetGroup: 'retail',
  },
  {
    id: 'sheet-7x35',
    name: '7 × 3.5 cm Box',
    shortTitle: 'Metric Product',
    description: 'Centimeter box & SKU label',
    width: 7,
    height: 3.5,
    unit: 'cm',
    defaultPadding: 0.3,
    recommendedCategory: 'any',
    presetGroup: 'retail',
  },
  {
    id: 'asset-5x25cm',
    name: '5 × 2.5 cm Asset',
    shortTitle: 'Equipment Plate',
    description: 'Hardware & IT asset serial tag',
    width: 5,
    height: 2.5,
    unit: 'cm',
    defaultPadding: 0.25,
    recommendedCategory: 'any',
    presetGroup: 'retail',
  },
  {
    id: 'qr-micro-25',
    name: '25 × 25 mm Micro',
    shortTitle: 'Micro QR / DM',
    description: 'PCB, electronics & tiny parts',
    width: 25,
    height: 25,
    unit: 'mm',
    defaultPadding: 2,
    recommendedCategory: '2D',
    presetGroup: 'qr',
  },
  {
    id: 'qr-square-50',
    name: '50 × 50 mm Square',
    shortTitle: 'Table & Menu QR',
    description: 'Wi-Fi, poster & counter scan QR',
    width: 50,
    height: 50,
    unit: 'mm',
    defaultPadding: 3.5,
    recommendedCategory: '2D',
    presetGroup: 'qr',
  },
];

export const PDF_PAGE_SIZES_MM: Record<'letter' | 'a4' | 'a5', { width: number; height: number; label: string }> = {
  letter: { width: 215.9, height: 279.4, label: 'US Letter (8.5 × 11 in)' },
  a4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  a5: { width: 148, height: 210, label: 'A5 (148 × 210 mm)' },
};
