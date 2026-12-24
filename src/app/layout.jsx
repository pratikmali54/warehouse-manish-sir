import './globals.css';
import { Montserrat, Poppins } from 'next/font/google';
import AosWaitCursor from '@/components/AosWaitCursor';
import SmoothScroll from '@/components/SmoothScroll';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-primary',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-secondary',
  display: 'swap',
});

export const metadata = {
  title: {
    default: 'Warehouse Management System (WMS)',
    template: '%s | Warehouse Management System',
  },
  description:
    'Enterprise Warehouse Management System for multi-warehouse inventory, purchasing, sales orders, dispatch, and real-time operational analytics.',
  openGraph: {
    title: 'Warehouse Management System (WMS)',
    description: 'Modern enterprise warehouse, inventory, purchasing, sales, and dispatch platform.',
    type: 'website',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F5F7' },
    { media: '(prefers-color-scheme: dark)', color: '#121214' },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${poppins.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('apple_theme');
                  var theme = saved || 'dark';
                  document.documentElement.setAttribute('data-theme', theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <SmoothScroll />
        <AosWaitCursor />
        {children}
      </body>
    </html>
  );
}
