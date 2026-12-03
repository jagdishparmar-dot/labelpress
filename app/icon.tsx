import { ImageResponse } from 'next/og';

export const size = {
  width: 48,
  height: 48,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0F172A',
          borderRadius: '11px',
          border: '2px solid #1E293B',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            height: '24px',
          }}
        >
          <div style={{ width: '4px', height: '24px', background: '#FFFFFF', borderRadius: '1px' }} />
          <div style={{ width: '2px', height: '24px', background: '#FFFFFF', borderRadius: '1px' }} />
          <div style={{ width: '5px', height: '24px', background: '#FFFFFF', borderRadius: '1px' }} />
          <div style={{ width: '2px', height: '24px', background: '#FFFFFF', borderRadius: '1px' }} />
          <div style={{ width: '4px', height: '24px', background: '#F54B1E', borderRadius: '1px' }} />
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
