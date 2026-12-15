import type { Metadata, Viewport } from 'next'
import './globals.css'

const SITE = process.env.SITE_URL || 'https://keevara.onrender.com'
const DESC = 'KEEVARA is a place for digital moments and Clippers: short vertical videos that document a journey. Follow real creators and innovators from Day 1 as they build their paths.'

export const metadata: Metadata = {
  title: 'KEEVARA — Make media relevant again.',
  description: DESC,
  applicationName: 'KEEVARA',
  manifest: '/manifest.json',
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32' }, { url: '/icon-192.png', sizes: '192x192' }], apple: '/apple-icon.png' },
  metadataBase: new URL(SITE),
  openGraph: { type: 'website', siteName: 'KEEVARA', title: 'KEEVARA — Make media relevant again.', description: DESC, images: [{ url: '/og.png', width: 1200, height: 630, alt: 'KEEVARA — Make media relevant again.' }] },
  twitter: { card: 'summary_large_image', title: 'KEEVARA — Make media relevant again.', description: DESC, images: ['/og.png'] },
  appleWebApp: { capable: true, title: 'KEEVARA', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'dark',
  themeColor: '#0a2419',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
