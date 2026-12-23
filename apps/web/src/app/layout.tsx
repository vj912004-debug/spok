import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { IBM_Plex_Sans, Source_Sans_3 } from 'next/font/google';
import { AuthProvider } from '@/lib/auth';
import './globals.css';

const display = IBM_Plex_Sans({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

const body = Source_Sans_3({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Sumesh Petroleum ERP 360° AI',
  description: 'Manufacturing, rental and service ERP for Sumesh Petroleum',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Sumesh AI' },
};

export const viewport: Viewport = {
  themeColor: '#123a6d',
};

const swBootstrap = `if('serviceWorker' in navigator){window.addEventListener('load',async()=>{try{const regs=await navigator.serviceWorker.getRegistrations();const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('sumesh-erp-')).map(k=>caches.delete(k)));if(${
  process.env.NODE_ENV === 'production' ? 'true' : 'false'
}){for(const r of regs){if(!(r.active&&r.active.scriptURL.includes('/sw.js'))){await r.unregister()}}await navigator.serviceWorker.register('/sw.js')}else{await Promise.all(regs.map(r=>r.unregister()))}}catch(e){}})}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full`}
      suppressHydrationWarning
    >
      {/* suppressHydrationWarning: browser extensions (e.g. QuillBot data-qb-installed) mutate <html>/<body> before hydrate */}
      <body className="min-h-full antialiased" suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
        <Script id="sumesh-sw-bootstrap" strategy="afterInteractive">
          {swBootstrap}
        </Script>
        <Script src="/login-fallback.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
