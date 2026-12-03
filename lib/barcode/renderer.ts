import bwipjs from 'bwip-js/browser';
import QRCode from 'qrcode';
import {
  FONT_MAP,
  FORMAT_MAP,
  resolveFontFamilyForCanvas,
  validateBarcodeInput,
} from './formats';
import { LabelConfig } from './types';
import { ptToMm, toMm, toPixels } from './units';

interface ParsedPath {
  d: string;
  fill?: string;
  fillRule?: 'evenodd' | 'nonzero';
  stroke?: string;
  strokeWidth?: number;
}

interface ParsedBwipSvg {
  vbWidth: number;
  vbHeight: number;
  paths: ParsedPath[];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripHash(hex: string): string {
  return hex.replace(/^#/, '').trim() || '000000';
}

function parseBwipSvgString(svgStr: string): ParsedBwipSvg {
  const vbMatch = svgStr.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const vbWidth = vbMatch ? parseFloat(vbMatch[1]) : 100;
  const vbHeight = vbMatch ? parseFloat(vbMatch[2]) : 100;

  const paths: ParsedPath[] = [];
  const pathRegex = /<path\s+([^>]+?)\s*\/?>/g;
  let match: RegExpExecArray | null;

  while ((match = pathRegex.exec(svgStr)) !== null) {
    const attrs = match[1];
    const dMatch = attrs.match(/d="([^"]+)"/);
    if (!dMatch) continue;

    const fillMatch = attrs.match(/fill="([^"]+)"/);
    const fillRuleMatch = attrs.match(/fill-rule="([^"]+)"/);
    const strokeMatch = attrs.match(/stroke="([^"]+)"/);
    const strokeWidthMatch = attrs.match(/stroke-width="([^"]+)"/);

    paths.push({
      d: dMatch[1],
      fill: fillMatch ? fillMatch[1] : undefined,
      fillRule: fillRuleMatch?.[1] === 'evenodd' ? 'evenodd' : 'nonzero',
      stroke: strokeMatch ? strokeMatch[1] : undefined,
      strokeWidth: strokeWidthMatch ? parseFloat(strokeWidthMatch[1]) : undefined,
    });
  }

  return { vbWidth, vbHeight, paths };
}

function isFinderCell(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

interface LabelGeometry {
  widthMm: number;
  heightMm: number;
  paddingMm: number;
  borderMm: number;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  captionText: string;
  captionFontMm: number;
  captionY: number;
  mainText: string;
  mainFontMm: number;
  mainTextY: number;
  symX: number;
  symY: number;
  symW: number;
  symH: number;
  textColor: string;
}

function computeLabelGeometry(
  rawValue: string,
  customLabel: string | undefined,
  config: LabelConfig,
  normalizedValue: string
): LabelGeometry {
  const widthMm = Math.max(8, toMm(config.width, config.unit));
  const heightMm = Math.max(8, toMm(config.height, config.unit));
  const borderMm = config.showBorder ? ptToMm(config.borderWidthPt) : 0;
  const paddingMm = Math.min(
    toMm(config.padding, config.unit),
    Math.min(widthMm, heightMm) * 0.35
  );

  const inset = paddingMm + borderMm * 0.5;
  const innerX = inset;
  const innerY = inset;
  const innerW = Math.max(2, widthMm - inset * 2);
  const innerH = Math.max(2, heightMm - inset * 2);

  const captionText = config.secondaryCaption.trim();
  const baseLabel =
    customLabel !== undefined && customLabel.trim() !== ''
      ? customLabel
      : config.customDisplayText.trim() !== ''
        ? config.customDisplayText
        : normalizedValue || rawValue;

  const mainText =
    config.textPlacement === 'hidden'
      ? ''
      : `${config.textPrefix}${baseLabel}${config.textSuffix}`;

  const mainFontMm = ptToMm(config.fontSizePt);
  const captionFontMm = Math.max(ptToMm(5), mainFontMm * 0.72);
  const gapMm = Math.max(0.4, config.textGapMm);

  let topReserved = 0;
  let bottomReserved = 0;
  let captionY = 0;
  let mainTextY = 0;

  if (captionText) {
    const capBlock = captionFontMm * 1.15 + gapMm * 0.75;
    captionY = innerY + captionFontMm * 0.9;
    topReserved += capBlock;
  }

  if (mainText && config.textPlacement === 'above') {
    const textBlock = mainFontMm * 1.15 + gapMm;
    mainTextY = innerY + topReserved + mainFontMm * 0.9;
    topReserved += textBlock;
  } else if (mainText && config.textPlacement === 'below') {
    const textBlock = mainFontMm * 1.15 + gapMm;
    bottomReserved += textBlock;
    mainTextY = innerY + innerH - mainFontMm * 0.22;
  }

  const symX = innerX;
  const symY = innerY + topReserved;
  const symW = innerW;
  const symH = Math.max(2, innerH - topReserved - bottomReserved);

  const textColor = config.matchForegroundText
    ? config.foregroundColor
    : config.textColor;

  return {
    widthMm,
    heightMm,
    paddingMm,
    borderMm,
    innerX,
    innerY,
    innerW,
    innerH,
    captionText,
    captionFontMm,
    captionY,
    mainText,
    mainFontMm,
    mainTextY,
    symX,
    symY,
    symW,
    symH,
    textColor,
  };
}

function getAlignedX(geom: LabelGeometry, align: LabelConfig['textAlign']): number {
  if (align === 'left') return geom.innerX;
  if (align === 'right') return geom.innerX + geom.innerW;
  return geom.innerX + geom.innerW / 2;
}

export interface RenderResult {
  valid: boolean;
  error?: string;
  svg: string;
  normalizedValue: string;
}

function buildQrSvgElements(
  value: string,
  geom: LabelGeometry,
  config: LabelConfig
): string {
  const qr = QRCode.create(value, { errorCorrectionLevel: config.qrEcc });
  const size = qr.modules.size;
  const data = qr.modules.data;

  const boxSide = Math.min(geom.symW, geom.symH);
  const startX = geom.symX + (geom.symW - boxSide) / 2;
  const startY = geom.symY + (geom.symH - boxSide) / 2;
  const cell = boxSide / size;

  const fg = config.foregroundColor;
  const eyeColor = config.qrCustomEyeColor ? config.qrEyeColor : fg;

  const parts: string[] = [];

  // Render data modules (skip finder areas)
  const moduleParts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinderCell(r, c, size)) continue;
      if (!data[r * size + c]) continue;

      const x = startX + c * cell;
      const y = startY + r * cell;

      if (config.qrModuleStyle === 'dots') {
        const cx = x + cell / 2;
        const cy = y + cell / 2;
        const rad = cell * 0.42;
        moduleParts.push(
          `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${rad.toFixed(3)}" />`
        );
      } else if (config.qrModuleStyle === 'rounded') {
        const pad = cell * 0.06;
        const w = cell - pad * 2;
        const rx = w * 0.28;
        moduleParts.push(
          `<rect x="${(x + pad).toFixed(3)}" y="${(y + pad).toFixed(3)}" width="${w.toFixed(3)}" height="${w.toFixed(3)}" rx="${rx.toFixed(3)}" />`
        );
      } else {
        // Overlap slightly by 0.015mm to prevent hairline SVG anti-alias gaps
        moduleParts.push(
          `<rect x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${(cell + 0.015).toFixed(3)}" height="${(cell + 0.015).toFixed(3)}" />`
        );
      }
    }
  }

  parts.push(`<g fill="${fg}">${moduleParts.join('')}</g>`);

  // Render 3 finder patterns cleanly
  const finderOrigins = [
    { r: 0, c: 0 },
    { r: 0, c: size - 7 },
    { r: size - 7, c: 0 },
  ];

  const eyeParts: string[] = [];
  for (const origin of finderOrigins) {
    const fx = startX + origin.c * cell;
    const fy = startY + origin.r * cell;
    const outerSide = 7 * cell;
    const strokeW = cell;
    const innerSide = 3 * cell;
    const innerX = fx + 2 * cell;
    const innerY = fy + 2 * cell;

    if (config.qrEyeStyle === 'circle') {
      const cx = fx + outerSide / 2;
      const cy = fy + outerSide / 2;
      eyeParts.push(
        `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(3 * cell).toFixed(3)}" fill="none" stroke="${eyeColor}" stroke-width="${strokeW.toFixed(3)}" />`
      );
      eyeParts.push(
        `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${(1.5 * cell).toFixed(3)}" fill="${eyeColor}" />`
      );
    } else if (config.qrEyeStyle === 'rounded') {
      const outerRx = cell * 1.4;
      const innerRx = cell * 0.7;
      eyeParts.push(
        `<rect x="${(fx + strokeW / 2).toFixed(3)}" y="${(fy + strokeW / 2).toFixed(3)}" width="${(outerSide - strokeW).toFixed(3)}" height="${(outerSide - strokeW).toFixed(3)}" rx="${outerRx.toFixed(3)}" fill="none" stroke="${eyeColor}" stroke-width="${strokeW.toFixed(3)}" />`
      );
      eyeParts.push(
        `<rect x="${innerX.toFixed(3)}" y="${innerY.toFixed(3)}" width="${innerSide.toFixed(3)}" height="${innerSide.toFixed(3)}" rx="${innerRx.toFixed(3)}" fill="${eyeColor}" />`
      );
    } else {
      eyeParts.push(
        `<rect x="${(fx + strokeW / 2).toFixed(3)}" y="${(fy + strokeW / 2).toFixed(3)}" width="${(outerSide - strokeW).toFixed(3)}" height="${(outerSide - strokeW).toFixed(3)}" fill="none" stroke="${eyeColor}" stroke-width="${strokeW.toFixed(3)}" />`
      );
      eyeParts.push(
        `<rect x="${innerX.toFixed(3)}" y="${innerY.toFixed(3)}" width="${innerSide.toFixed(3)}" height="${innerSide.toFixed(3)}" fill="${eyeColor}" />`
      );
    }
  }

  parts.push(`<g>${eyeParts.join('')}</g>`);
  return parts.join('');
}

function buildBwipRaw(
  normalizedValue: string,
  config: LabelConfig
): ParsedBwipSvg {
  const spec = FORMAT_MAP[config.format];
  const is1D = spec?.category === '1D';

  const opts: Parameters<typeof bwipjs.toSVG>[0] = {
    bcid: config.format,
    text: normalizedValue,
    barcolor: stripHash(config.foregroundColor),
    includetext: false,
    scale: 2,
  };

  if (is1D) {
    opts.height = 14;
    if (spec?.supportsCheckDigit) {
      opts.includecheck = config.includeCheckDigit;
    }
  }

  const rawSvg = bwipjs.toSVG(opts);
  return parseBwipSvgString(rawSvg);
}

export function renderLabelToSVG(
  rawValue: string,
  customLabel: string | undefined,
  config: LabelConfig
): RenderResult {
  const validation = validateBarcodeInput(config.format, rawValue);
  if (!validation.valid) {
    return {
      valid: false,
      error: validation.error,
      svg: '',
      normalizedValue: validation.normalized,
    };
  }

  const normalizedValue = validation.normalized;
  const geom = computeLabelGeometry(rawValue, customLabel, config, normalizedValue);
  const fontOption = FONT_MAP[config.fontId] || FONT_MAP.jetbrains;
  const fontFamily = fontOption.svgFallback;

  let symbolMarkup = '';
  try {
    if (config.format === 'qrcode') {
      symbolMarkup = buildQrSvgElements(normalizedValue, geom, config);
    } else {
      const parsed = buildBwipRaw(normalizedValue, config);
      const spec = FORMAT_MAP[config.format];
      const is2D = spec?.category === '2D';

      let drawW = geom.symW;
      let drawH = geom.symH;
      let offsetX = geom.symX;
      let offsetY = geom.symY;

      if (is2D) {
        const scale = Math.min(geom.symW / parsed.vbWidth, geom.symH / parsed.vbHeight);
        drawW = parsed.vbWidth * scale;
        drawH = parsed.vbHeight * scale;
        offsetX = geom.symX + (geom.symW - drawW) / 2;
        offsetY = geom.symY + (geom.symH - drawH) / 2;
      } else {
        drawH = geom.symH * config.barHeightRatio;
        offsetY = geom.symY + (geom.symH - drawH) / 2;
      }

      const sx = drawW / parsed.vbWidth;
      const sy = drawH / parsed.vbHeight;

      const pathsMarkup = parsed.paths
        .map((p) => {
          const attrs: string[] = [`d="${p.d}"`];
          if (p.fill) attrs.push(`fill="${p.fill}"`);
          else attrs.push(`fill="none"`);
          if (p.fillRule) attrs.push(`fill-rule="${p.fillRule}"`);
          if (p.stroke) attrs.push(`stroke="${p.stroke}"`);
          if (p.strokeWidth !== undefined) attrs.push(`stroke-width="${p.strokeWidth}"`);
          return `<path ${attrs.join(' ')} />`;
        })
        .join('');

      symbolMarkup = `<g transform="translate(${offsetX.toFixed(3)}, ${offsetY.toFixed(3)}) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})">${pathsMarkup}</g>`;
    }
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Unable to encode payload for this format',
      svg: '',
      normalizedValue,
    };
  }

  const radius = Math.min(
    config.cornerRadiusMm,
    Math.min(geom.widthMm, geom.heightMm) / 2
  );

  const bgElement = config.transparentBg
    ? ''
    : `<rect x="0" y="0" width="${geom.widthMm.toFixed(3)}" height="${geom.heightMm.toFixed(3)}" rx="${radius.toFixed(3)}" fill="${config.backgroundColor}" />`;

  const borderElement = config.showBorder
    ? `<rect x="${(geom.borderMm / 2).toFixed(3)}" y="${(geom.borderMm / 2).toFixed(3)}" width="${(geom.widthMm - geom.borderMm).toFixed(3)}" height="${(geom.heightMm - geom.borderMm).toFixed(3)}" rx="${Math.max(0, radius - geom.borderMm / 2).toFixed(3)}" fill="none" stroke="${config.borderColor}" stroke-width="${geom.borderMm.toFixed(3)}" />`
    : '';

  const textAnchor =
    config.textAlign === 'left'
      ? 'start'
      : config.textAlign === 'right'
        ? 'end'
        : 'middle';
  const textX = getAlignedX(geom, config.textAlign);

  const captionElement = geom.captionText
    ? `<text x="${textX.toFixed(3)}" y="${geom.captionY.toFixed(3)}" text-anchor="${textAnchor}" font-family="${escapeXml(fontFamily)}" font-size="${geom.captionFontMm.toFixed(3)}" font-weight="600" fill="${geom.textColor}" opacity="0.72">${escapeXml(geom.captionText)}</text>`
    : '';

  const mainTextElement = geom.mainText
    ? `<text x="${textX.toFixed(3)}" y="${geom.mainTextY.toFixed(3)}" text-anchor="${textAnchor}" font-family="${escapeXml(fontFamily)}" font-size="${geom.mainFontMm.toFixed(3)}" font-weight="${config.fontWeight}" letter-spacing="${config.letterSpacingEm}em" fill="${geom.textColor}">${escapeXml(geom.mainText)}</text>`
    : '';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${config.width}${config.unit}" height="${config.height}${config.unit}" viewBox="0 0 ${geom.widthMm.toFixed(3)} ${geom.heightMm.toFixed(3)}">`,
    bgElement,
    symbolMarkup,
    captionElement,
    mainTextElement,
    borderElement,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('');

  return {
    valid: true,
    svg,
    normalizedValue,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderLabelToCanvas(
  canvas: HTMLCanvasElement,
  rawValue: string,
  customLabel: string | undefined,
  config: LabelConfig,
  overrideDpi?: number,
  forceOpaqueBackground?: boolean
): { valid: boolean; error?: string; normalizedValue: string } {
  const validation = validateBarcodeInput(config.format, rawValue);
  if (!validation.valid) {
    return {
      valid: false,
      error: validation.error,
      normalizedValue: validation.normalized,
    };
  }

  const normalizedValue = validation.normalized;
  const dpi = overrideDpi || config.dpi;
  const pxW = toPixels(config.width, config.unit, dpi);
  const pxH = toPixels(config.height, config.unit, dpi);

  canvas.width = pxW;
  canvas.height = pxH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { valid: false, error: 'Canvas 2D context unavailable', normalizedValue };
  }

  const geom = computeLabelGeometry(rawValue, customLabel, config, normalizedValue);
  const scaleMmToPx = pxW / geom.widthMm;

  ctx.save();
  ctx.clearRect(0, 0, pxW, pxH);
  ctx.scale(scaleMmToPx, scaleMmToPx);

  const radius = Math.min(
    config.cornerRadiusMm,
    Math.min(geom.widthMm, geom.heightMm) / 2
  );

  // Background
  if (!config.transparentBg || forceOpaqueBackground) {
    ctx.fillStyle = config.transparentBg ? '#FFFFFF' : config.backgroundColor;
    if (radius > 0) {
      drawRoundedRectPath(ctx, 0, 0, geom.widthMm, geom.heightMm, radius);
      ctx.fill();
    } else {
      ctx.fillRect(0, 0, geom.widthMm, geom.heightMm);
    }
  }

  // Symbol
  try {
    if (config.format === 'qrcode') {
      const qr = QRCode.create(normalizedValue, { errorCorrectionLevel: config.qrEcc });
      const size = qr.modules.size;
      const data = qr.modules.data;
      const boxSide = Math.min(geom.symW, geom.symH);
      const startX = geom.symX + (geom.symW - boxSide) / 2;
      const startY = geom.symY + (geom.symH - boxSide) / 2;
      const cell = boxSide / size;
      const fg = config.foregroundColor;
      const eyeColor = config.qrCustomEyeColor ? config.qrEyeColor : fg;

      ctx.fillStyle = fg;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (isFinderCell(r, c, size)) continue;
          if (!data[r * size + c]) continue;

          const x = startX + c * cell;
          const y = startY + r * cell;

          if (config.qrModuleStyle === 'dots') {
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.42, 0, Math.PI * 2);
            ctx.fill();
          } else if (config.qrModuleStyle === 'rounded') {
            const pad = cell * 0.06;
            const w = cell - pad * 2;
            drawRoundedRectPath(ctx, x + pad, y + pad, w, w, w * 0.28);
            ctx.fill();
          } else {
            ctx.fillRect(x, y, cell + 0.015, cell + 0.015);
          }
        }
      }

      const finderOrigins = [
        { r: 0, c: 0 },
        { r: 0, c: size - 7 },
        { r: size - 7, c: 0 },
      ];
      for (const origin of finderOrigins) {
        const fx = startX + origin.c * cell;
        const fy = startY + origin.r * cell;
        const outerSide = 7 * cell;
        const strokeW = cell;
        const innerSide = 3 * cell;
        const innerX = fx + 2 * cell;
        const innerY = fy + 2 * cell;

        ctx.strokeStyle = eyeColor;
        ctx.fillStyle = eyeColor;
        ctx.lineWidth = strokeW;

        if (config.qrEyeStyle === 'circle') {
          const cx = fx + outerSide / 2;
          const cy = fy + outerSide / 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 3 * cell, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, 1.5 * cell, 0, Math.PI * 2);
          ctx.fill();
        } else if (config.qrEyeStyle === 'rounded') {
          drawRoundedRectPath(
            ctx,
            fx + strokeW / 2,
            fy + strokeW / 2,
            outerSide - strokeW,
            outerSide - strokeW,
            cell * 1.4
          );
          ctx.stroke();
          drawRoundedRectPath(ctx, innerX, innerY, innerSide, innerSide, cell * 0.7);
          ctx.fill();
        } else {
          ctx.strokeRect(
            fx + strokeW / 2,
            fy + strokeW / 2,
            outerSide - strokeW,
            outerSide - strokeW
          );
          ctx.fillRect(innerX, innerY, innerSide, innerSide);
        }
      }
    } else {
      const parsed = buildBwipRaw(normalizedValue, config);
      const spec = FORMAT_MAP[config.format];
      const is2D = spec?.category === '2D';

      let drawW = geom.symW;
      let drawH = geom.symH;
      let offsetX = geom.symX;
      let offsetY = geom.symY;

      if (is2D) {
        const scale = Math.min(geom.symW / parsed.vbWidth, geom.symH / parsed.vbHeight);
        drawW = parsed.vbWidth * scale;
        drawH = parsed.vbHeight * scale;
        offsetX = geom.symX + (geom.symW - drawW) / 2;
        offsetY = geom.symY + (geom.symH - drawH) / 2;
      } else {
        drawH = geom.symH * config.barHeightRatio;
        offsetY = geom.symY + (geom.symH - drawH) / 2;
      }

      const sx = drawW / parsed.vbWidth;
      const sy = drawH / parsed.vbHeight;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(sx, sy);

      for (const p of parsed.paths) {
        const path2d = new Path2D(p.d);
        if (p.fill && p.fill !== 'none') {
          ctx.fillStyle = p.fill;
          ctx.fill(path2d, p.fillRule || 'nonzero');
        }
        if (p.stroke && p.stroke !== 'none') {
          ctx.strokeStyle = p.stroke;
          ctx.lineWidth = p.strokeWidth || 1;
          ctx.lineCap = 'butt';
          ctx.stroke(path2d);
        }
      }

      ctx.restore();
    }
  } catch (err) {
    ctx.restore();
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Unable to encode value',
      normalizedValue,
    };
  }

  // Typography in native DPI pixel coordinates for crisp hinting
  const fontFamily = resolveFontFamilyForCanvas(config.fontId);
  const textXpx = getAlignedX(geom, config.textAlign) * scaleMmToPx;
  ctx.textAlign =
    config.textAlign === 'left'
      ? 'left'
      : config.textAlign === 'right'
        ? 'right'
        : 'center';

  if (geom.captionText) {
    const capFontPx = geom.captionFontMm * scaleMmToPx;
    const capYpx = geom.captionY * scaleMmToPx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = geom.textColor;
    ctx.textAlign =
      config.textAlign === 'left'
        ? 'left'
        : config.textAlign === 'right'
          ? 'right'
          : 'center';
    ctx.font = `600 ${capFontPx.toFixed(2)}px ${fontFamily}`;
    ctx.fillText(geom.captionText, textXpx, capYpx);
    ctx.restore();
  }

  if (geom.mainText) {
    const mainFontPx = geom.mainFontMm * scaleMmToPx;
    const mainYpx = geom.mainTextY * scaleMmToPx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = geom.textColor;
    ctx.textAlign =
      config.textAlign === 'left'
        ? 'left'
        : config.textAlign === 'right'
          ? 'right'
          : 'center';
    ctx.font = `${config.fontWeight} ${mainFontPx.toFixed(2)}px ${fontFamily}`;
    if ('letterSpacing' in ctx && config.letterSpacingEm !== 0) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        `${(config.letterSpacingEm * mainFontPx).toFixed(2)}px`;
    }
    ctx.fillText(geom.mainText, textXpx, mainYpx);
    ctx.restore();
  }

  // Border
  if (config.showBorder && geom.borderMm > 0) {
    ctx.strokeStyle = config.borderColor;
    ctx.lineWidth = geom.borderMm;
    const half = geom.borderMm / 2;
    if (radius > 0) {
      drawRoundedRectPath(
        ctx,
        half,
        half,
        geom.widthMm - geom.borderMm,
        geom.heightMm - geom.borderMm,
        Math.max(0, radius - half)
      );
      ctx.stroke();
    } else {
      ctx.strokeRect(
        half,
        half,
        geom.widthMm - geom.borderMm,
        geom.heightMm - geom.borderMm
      );
    }
  }

  ctx.restore();
  return { valid: true, normalizedValue };
}
