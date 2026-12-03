import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const displayFont = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TM-Lingo',
  description:
    'Nền tảng học đa ngôn ngữ và đọc truyện tương tác theo lộ trình từng lứa tuổi từ Mầm non đến Lớp 12 dành cho gia đình.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'TM-Lingo',
    description:
      'Nền tảng học đa ngôn ngữ và đọc truyện tương tác theo lộ trình từng lứa tuổi từ Mầm non đến Lớp 12 dành cho gia đình.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TM-Lingo',
  },
};

export const viewport: Viewport = {
  // Browser chrome follows the active scheme; keep these in sync with
  // --accent-600 and the dark app background in app/globals.css.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0284C7' },
    { media: '(prefers-color-scheme: dark)', color: '#080A0F' },
  ],
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${displayFont.variable} ${bodyFont.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[var(--app-bg)] text-[var(--app-fg)] antialiased"
      >
        {children}
      </body>
    </html>
  );
}
