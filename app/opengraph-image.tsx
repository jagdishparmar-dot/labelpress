import { ImageResponse } from 'next/og';

export const alt = 'LabelPress – Barcode & QR Code Generator';
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: '#0A0D14',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: '#C8340D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '3px',
              }}
            >
              <div style={{ width: '4px', height: '24px', background: '#FFFFFF' }} />
              <div style={{ width: '2px', height: '24px', background: '#FFFFFF' }} />
              <div style={{ width: '6px', height: '24px', background: '#FFFFFF' }} />
              <div style={{ width: '3px', height: '24px', background: '#FFFFFF' }} />
            </div>
            <span style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em' }}>
              LabelPress
            </span>
          </div>
          <span style={{ fontSize: '20px', color: '#94A3B8' }}>
            15 Symbologies · Batch ZIP & PDF
          </span>
        </div>

        {/* Center headline + visual label preview */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '48px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '640px' }}>
            <div style={{ fontSize: '56px', fontWeight: 700, lineHeight: 1.12, letterSpacing: '-0.03em' }}>
              Barcode & QR Code Studio
            </div>
            <div style={{ fontSize: '24px', color: '#CBD5E1', lineHeight: 1.45 }}>
              Custom physical dimensions in in, mm, or cm, flexible text placement,
              bulk CSV import, and print-ready PDF or image exports.
            </div>
          </div>

          {/* Crisp stylized barcode label card */}
          <div
            style={{
              width: '360px',
              height: '220px',
              borderRadius: '20px',
              background: '#FFFFFF',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'stretch',
                gap: '6px',
                height: '112px',
              }}
            >
              <div style={{ width: '10px', background: '#0F172A' }} />
              <div style={{ width: '4px', background: '#0F172A' }} />
              <div style={{ width: '14px', background: '#0F172A' }} />
              <div style={{ width: '5px', background: '#0F172A' }} />
              <div style={{ width: '9px', background: '#0F172A' }} />
              <div style={{ width: '14px', background: '#0F172A' }} />
              <div style={{ width: '4px', background: '#0F172A' }} />
              <div style={{ width: '12px', background: '#C8340D' }} />
              <div style={{ width: '5px', background: '#0F172A' }} />
              <div style={{ width: '10px', background: '#0F172A' }} />
              <div style={{ width: '4px', background: '#0F172A' }} />
              <div style={{ width: '14px', background: '#0F172A' }} />
              <div style={{ width: '6px', background: '#0F172A' }} />
              <div style={{ width: '10px', background: '#0F172A' }} />
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#0F172A', letterSpacing: '0.08em' }}>
              SKU-4092-BLK-M
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', fontSize: '18px', color: '#94A3B8' }}>
          <span>QR Code</span>
          <span>·</span>
          <span>Data Matrix</span>
          <span>·</span>
          <span>Code 128</span>
          <span>·</span>
          <span>EAN-13</span>
          <span>·</span>
          <span>UPC-A</span>
          <span>·</span>
          <span>PDF417</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
