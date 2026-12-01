import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Montserrat } from 'next/font/google';
import { Providers } from '@/components/layout/Providers';
import './globals.css';

/* Self-hosted Google fonts: no layout shift, no request to Google from the browser. */
const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-display', display: 'swap' });
const ui = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600', '700'], style: ['normal', 'italic'], variable: '--font-ui', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'rôle.', template: '%s · rôle.' },
  description: 'Verified hiring, both ways.',
  icons: { icon: [{ url: '/assets/favicon.svg', type: 'image/svg+xml' }, { url: '/assets/favicon.png', type: 'image/png' }] },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#141414' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
