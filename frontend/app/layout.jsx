import './globals.css';

export const metadata = {
  title: 'rôle.',
  description: 'Verified hiring, both ways.',
  icons: { icon: [{ url: '/assets/favicon.svg', type: 'image/svg+xml' }, { url: '/assets/favicon.png', type: 'image/png' }] },
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500&family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
