import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Decemberlands',
  description:
    'Explore a living 3D snowy Christmas village with friends. Decorate the giant tree, exchange 3D gifts, glide on frozen ice, listen to music, and dance beneath the aurora.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#060f24',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="overflow-hidden bg-[#060f24] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
