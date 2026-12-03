import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { ensureLabelFontLoaded } from './formats';
import { renderLabelToCanvas, renderLabelToSVG } from './renderer';
import {
  BatchExportImageFormat,
  BatchItem,
  LabelConfig,
  PdfExportOptions,
} from './types';
import { PDF_PAGE_SIZES_MM, toMm } from './units';

function sanitizeFilename(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality = 0.96
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode canvas image.'));
      },
      mimeType,
      quality
    );
  });
}

export async function exportSingleImage(
  item: Pick<BatchItem, 'value' | 'displayText' | 'filename'>,
  config: LabelConfig,
  format: BatchExportImageFormat
): Promise<void> {
  const baseName = sanitizeFilename(
    item.filename || item.displayText || item.value,
    `label_${config.format}`
  );

  if (format === 'svg') {
    const res = renderLabelToSVG(item.value, item.displayText, config);
    if (!res.valid) throw new Error(res.error || 'Invalid input');
    const blob = new Blob([res.svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, `${baseName}.svg`);
    return;
  }

  await ensureLabelFontLoaded(
    config.fontId,
    config.fontWeight,
    Boolean(config.secondaryCaption.trim())
  );

  const canvas = document.createElement('canvas');
  const res = renderLabelToCanvas(
    canvas,
    item.value,
    item.displayText,
    config,
    config.dpi,
    format === 'jpg'
  );
  if (!res.valid) throw new Error(res.error || 'Invalid input');

  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const blob = await canvasToBlob(canvas, mime);
  triggerDownload(blob, `${baseName}.${format}`);
}

export async function exportSinglePdf(
  item: Pick<BatchItem, 'value' | 'displayText' | 'filename'>,
  config: LabelConfig
): Promise<void> {
  const widthMm = Math.max(8, toMm(config.width, config.unit));
  const heightMm = Math.max(8, toMm(config.height, config.unit));
  const orientation = widthMm >= heightMm ? 'landscape' : 'portrait';

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: [widthMm, heightMm],
    compress: true,
  });

  await ensureLabelFontLoaded(
    config.fontId,
    config.fontWeight,
    Boolean(config.secondaryCaption.trim())
  );

  const canvas = document.createElement('canvas');
  const printDpi = Math.max(300, config.dpi);
  const res = renderLabelToCanvas(
    canvas,
    item.value,
    item.displayText,
    config,
    printDpi,
    true
  );
  if (!res.valid) throw new Error(res.error || 'Invalid input');

  const dataUrl = canvas.toDataURL('image/png');
  doc.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm, undefined, 'FAST');

  const baseName = sanitizeFilename(
    item.filename || item.displayText || item.value,
    `label_${config.format}`
  );
  doc.save(`${baseName}.pdf`);
}

export async function exportBatchImagesZip(
  items: BatchItem[],
  config: LabelConfig,
  format: BatchExportImageFormat,
  onProgress?: (completed: number, total: number) => void
): Promise<number> {
  const validItems = items.filter((i) => i.valid);
  if (validItems.length === 0) {
    throw new Error('No valid items in batch queue to export.');
  }

  if (format !== 'svg') {
    await ensureLabelFontLoaded(
      config.fontId,
      config.fontWeight,
      Boolean(config.secondaryCaption.trim())
    );
  }

  const zip = new JSZip();
  const usedNames = new Map<string, number>();
  const canvas = document.createElement('canvas');
  let exportedCount = 0;

  for (let i = 0; i < validItems.length; i++) {
    const item = validItems[i];
    const rawBase = sanitizeFilename(
      item.filename || item.displayText || item.value,
      `label_${i + 1}`
    );
    const count = (usedNames.get(rawBase) || 0) + 1;
    usedNames.set(rawBase, count);
    const fileName = count === 1 ? `${rawBase}.${format}` : `${rawBase}_${count}.${format}`;

    if (format === 'svg') {
      const res = renderLabelToSVG(item.value, item.displayText, config);
      if (res.valid) {
        zip.file(fileName, res.svg);
        exportedCount += 1;
      }
    } else {
      const res = renderLabelToCanvas(
        canvas,
        item.value,
        item.displayText,
        config,
        config.dpi,
        format === 'jpg'
      );
      if (res.valid) {
        const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
        const blob = await canvasToBlob(canvas, mime);
        zip.file(fileName, blob);
        exportedCount += 1;
      }
    }

    onProgress?.(i + 1, validItems.length);
    if (i % 8 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (exportedCount === 0) {
    throw new Error('None of the queued labels could be encoded in the selected format.');
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const timestamp = new Date().toISOString().slice(0, 10);
  triggerDownload(zipBlob, `labelpress_${config.format}_${format}_${timestamp}.zip`);
  return exportedCount;
}

export function computeSheetGridMetrics(
  config: LabelConfig,
  pdfOptions: PdfExportOptions
) {
  const pageSpec = PDF_PAGE_SIZES_MM[pdfOptions.pageSize];
  const pageW =
    pdfOptions.orientation === 'landscape' ? pageSpec.height : pageSpec.width;
  const pageH =
    pdfOptions.orientation === 'landscape' ? pageSpec.width : pageSpec.height;

  const labelW = Math.max(8, toMm(config.width, config.unit));
  const labelH = Math.max(8, toMm(config.height, config.unit));

  const headerReserve = pdfOptions.showSheetHeader ? 12 : 0;
  const usableW = Math.max(10, pageW - pdfOptions.marginMm * 2);
  const usableH = Math.max(10, pageH - pdfOptions.marginMm * 2 - headerReserve);

  const autoCols = Math.max(
    1,
    Math.floor((usableW + pdfOptions.gapXMm) / (labelW + pdfOptions.gapXMm))
  );
  const autoRows = Math.max(
    1,
    Math.floor((usableH + pdfOptions.gapYMm) / (labelH + pdfOptions.gapYMm))
  );

  const cols = pdfOptions.autoColumns ? autoCols : Math.max(1, pdfOptions.columns);
  const rows = pdfOptions.autoColumns ? autoRows : Math.max(1, pdfOptions.rows);

  return {
    pageW,
    pageH,
    labelW,
    labelH,
    headerReserve,
    cols,
    rows,
    perPage: cols * rows,
  };
}

function drawCropMarks(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const markLen = 2.2;
  const offset = 0.8;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.18);

  // Top-left
  doc.line(x - offset - markLen, y, x - offset, y);
  doc.line(x, y - offset - markLen, x, y - offset);
  // Top-right
  doc.line(x + w + offset, y, x + w + offset + markLen, y);
  doc.line(x + w, y - offset - markLen, x + w, y - offset);
  // Bottom-left
  doc.line(x - offset - markLen, y + h, x - offset, y + h);
  doc.line(x, y + h + offset, x, y + h + offset + markLen);
  // Bottom-right
  doc.line(x + w + offset, y + h, x + w + offset + markLen, y + h);
  doc.line(x + w, y + h + offset, x + w, y + h + offset + markLen);
}

export async function exportBatchPdf(
  items: BatchItem[],
  config: LabelConfig,
  pdfOptions: PdfExportOptions,
  onProgress?: (completed: number, total: number) => void
): Promise<number> {
  const validItems = items.filter((i) => i.valid);
  if (validItems.length === 0) {
    throw new Error('No valid items in batch queue to export.');
  }

  await ensureLabelFontLoaded(
    config.fontId,
    config.fontWeight,
    Boolean(config.secondaryCaption.trim())
  );

  const printDpi = Math.max(300, config.dpi);
  const canvas = document.createElement('canvas');
  const timestamp = new Date().toISOString().slice(0, 10);

  if (pdfOptions.layoutMode === 'per-label') {
    const labelW = Math.max(8, toMm(config.width, config.unit));
    const labelH = Math.max(8, toMm(config.height, config.unit));
    const orientation = labelW >= labelH ? 'landscape' : 'portrait';

    const doc = new jsPDF({
      orientation,
      unit: 'mm',
      format: [labelW, labelH],
      compress: true,
    });

    let exportedCount = 0;
    for (let i = 0; i < validItems.length; i++) {
      const item = validItems[i];
      const res = renderLabelToCanvas(
        canvas,
        item.value,
        item.displayText,
        config,
        printDpi,
        true
      );
      if (res.valid) {
        if (exportedCount > 0) {
          doc.addPage([labelW, labelH], orientation);
        }
        const dataUrl = canvas.toDataURL('image/png');
        doc.addImage(dataUrl, 'PNG', 0, 0, labelW, labelH, undefined, 'FAST');
        exportedCount += 1;
      }
      onProgress?.(i + 1, validItems.length);
      if (i % 6 === 0) await new Promise((r) => setTimeout(r, 0));
    }

    if (exportedCount === 0) {
      throw new Error('None of the queued labels could be encoded in the selected format.');
    }

    doc.save(`labelpress_${config.format}_labels_${timestamp}.pdf`);
    return exportedCount;
  }

  // Printable sheet grid mode
  const metrics = computeSheetGridMetrics(config, pdfOptions);
  const doc = new jsPDF({
    orientation: pdfOptions.orientation,
    unit: 'mm',
    format: pdfOptions.pageSize,
    compress: true,
  });

  const totalSheets = Math.ceil(validItems.length / metrics.perPage);
  const gridWidth =
    metrics.cols * metrics.labelW + (metrics.cols - 1) * pdfOptions.gapXMm;
  const startX = Math.max(
    pdfOptions.marginMm,
    (metrics.pageW - gridWidth) / 2
  );
  const startY = pdfOptions.marginMm + metrics.headerReserve;

  const drawSheetHeader = (pageIndex: number) => {
    if (!pdfOptions.showSheetHeader) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const title = pdfOptions.sheetHeaderTitle.trim() || 'LabelPress Batch Sheet';
    doc.text(title, pdfOptions.marginMm, pdfOptions.marginMm + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const meta = `Sheet ${pageIndex + 1} of ${totalSheets}  ·  ${validItems.length} labels  ·  ${config.width}×${config.height} ${config.unit}`;
    doc.text(meta, metrics.pageW - pdfOptions.marginMm, pdfOptions.marginMm + 5, {
      align: 'right',
    });
  };

  drawSheetHeader(0);

  for (let i = 0; i < validItems.length; i++) {
    const slotOnPage = i % metrics.perPage;
    const sheetIndex = Math.floor(i / metrics.perPage);

    if (i > 0 && slotOnPage === 0) {
      doc.addPage(pdfOptions.pageSize, pdfOptions.orientation);
      drawSheetHeader(sheetIndex);
    }

    const col = slotOnPage % metrics.cols;
    const row = Math.floor(slotOnPage / metrics.cols);
    const x = startX + col * (metrics.labelW + pdfOptions.gapXMm);
    const y = startY + row * (metrics.labelH + pdfOptions.gapYMm);

    const item = validItems[i];
    const res = renderLabelToCanvas(
      canvas,
      item.value,
      item.displayText,
      config,
      printDpi,
      true
    );
    if (res.valid) {
      const dataUrl = canvas.toDataURL('image/png');
      doc.addImage(
        dataUrl,
        'PNG',
        x,
        y,
        metrics.labelW,
        metrics.labelH,
        undefined,
        'FAST'
      );
      if (pdfOptions.showCropMarks) {
        drawCropMarks(doc, x, y, metrics.labelW, metrics.labelH);
      }
    }

    onProgress?.(i + 1, validItems.length);
    if (i % 6 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  doc.save(`labelpress_${config.format}_sheet_${timestamp}.pdf`);
  return validItems.length;
}
