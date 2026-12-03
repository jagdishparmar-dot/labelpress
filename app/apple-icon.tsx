import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
          borderRadius: '36px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            height: '90px',
          }}
        >
          <div style={{ width: '13px', height: '90px', background: '#FFFFFF', borderRadius: '3px' }} />
          <div style={{ width: '7px', height: '90px', background: '#FFFFFF', borderRadius: '3px' }} />
          <div style={{ width: '18px', height: '90px', background: '#FFFFFF', borderRadius: '3px' }} />
          <div style={{ width: '7px', height: '90px', background: '#FFFFFF', borderRadius: '3px' }} />
          <div style={{ width: '13px', height: '90px', background: '#F54B1E', borderRadius: '3px' }} />
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
