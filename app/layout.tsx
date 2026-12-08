import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jaft',
  description: 'Tout ce que tu as aimé en ligne, rangé sur une seule étagère.',
  appleWebApp: { capable: true, title: 'Jaft', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#FFFFFF', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
