import type { Metadata, Viewport } from 'next';
import {
  Plus_Jakarta_Sans,
  DM_Sans,
  JetBrains_Mono,
  IBM_Plex_Mono,
  Oswald,
  Lora,
} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-ibm-plex',
  display: 'swap',
});

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-oswald',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

function resolveSiteUrl(): URL {
  const raw = process.env.APP_URL;
  if (raw && /^https?:\/\//i.test(raw)) {
    return new URL(raw);
  }
  return new URL('http://localhost:3000');
}

const SITE_URL = resolveSiteUrl();
const SITE_TITLE = 'LabelPress – Barcode & QR Code Generator';
const SITE_DESCRIPTION =
  'Create 1D barcodes and QR codes with custom inches/mm/cm dimensions, fonts, text placement, bulk CSV import, and batch PDF or ZIP export.';

export const viewport: Viewport = {
  themeColor: '#C8340D',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: {
    default: SITE_TITLE,
    template: '%s | LabelPress',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'LabelPress',
  keywords: [
    'barcode generator',
    'QR code generator',
    'bulk barcode generator',
    'Code 128 generator',
    'EAN-13 barcode',
    'UPC-A barcode',
    'Data Matrix generator',
    'PDF417 generator',
    'printable barcode PDF sheet',
    'CSV barcode import',
    'SVG barcode export',
  ],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/icon', type: 'image/png', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: [{ url: '/icon', type: 'image/png', sizes: '48x48' }],
    apple: [{ url: '/apple-icon', type: 'image/png', sizes: '180x180' }],
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: 'LabelPress',
    url: '/',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'LabelPress',
  url: SITE_URL.origin,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'All',
  browserRequirements: 'Requires JavaScript. Works in modern browsers.',
  description: SITE_DESCRIPTION,
  featureList: [
    '15 1D and 2D symbologies including QR Code, Data Matrix, PDF417, Aztec, Code 128, EAN-13, and UPC-A',
    'Custom physical dimensions in inches, millimeters, and centimeters at selectable DPI',
    'Customizable label text placement (above, below, left, right, hidden), fonts, and styling',
    'Bulk CSV, TSV, JSON, paste list, and sequential series import',
    'Batch export as PNG/SVG/JPG ZIP archives, per-label thermal PDFs, or multi-up print sheets',
    'JSON configuration preset export and import',
  ],
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${ibmPlexMono.variable} ${oswald.variable} ${lora.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-white text-slate-900 antialiased font-sans selection:bg-[#F54B1E] selection:text-white"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        {children}
      </body>
    </html>
  );
}
