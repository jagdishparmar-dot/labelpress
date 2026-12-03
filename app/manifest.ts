import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LabelPress – Barcode & QR Code Generator',
    short_name: 'LabelPress',
    description:
      'Create 1D barcodes and QR codes with custom inches/mm/cm dimensions, fonts, text placement, bulk CSV import, and batch PDF or ZIP export.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#C8340D',
    icons: [
      {
        src: '/icon',
        sizes: '48x48',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
