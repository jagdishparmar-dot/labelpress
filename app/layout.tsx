import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'LabelPress — Barcode & QR Code Studio',
  description:
    'Precision barcode and QR code generator with multi-format support, bulk CSV/TSV import, custom physical dimensions, typography controls, and batch image or PDF export.',
  openGraph: {
    title: 'LabelPress — Barcode & QR Code Studio',
    description:
      'Precision barcode and QR code generator with multi-format support, bulk CSV/TSV import, custom physical dimensions, typography controls, and batch image or PDF export.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LabelPress — Barcode & QR Code Studio',
    description:
      'Precision barcode and QR code generator with multi-format support, bulk CSV/TSV import, custom physical dimensions, typography controls, and batch image or PDF export.',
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
        {children}
      </body>
    </html>
  );
}
