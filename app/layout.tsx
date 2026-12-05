import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from './components/Header';
import Footer from './components/Footer';

const inter = Inter({ subsets: ['latin'] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://clever-liger-2e7c60.netlify.app';
const siteTitle = 'NoteSynth - Transform Courses into Beautiful Notes';
const siteDescription =
  'Download Udemy course and YouTube video captions as organized Markdown files, and optionally turn them into structured study notes with Claude, Groq or Gemini.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: '%s | NoteSynth' },
  description: siteDescription,
  keywords: ['Udemy', 'YouTube', 'captions', 'notes', 'AI', 'Claude', 'markdown', 'course notes', 'learning'],
  applicationName: 'NoteSynth',
  openGraph: {
    type: 'website',
    siteName: 'NoteSynth',
    title: siteTitle,
    description: siteDescription,
    url: '/',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

// Runs before the first paint so the saved theme (or the OS setting) applies without a flash.
const themeScript = `(function(){try{var t=null;try{t=localStorage.getItem('theme')}catch(e){}var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.className} min-h-full flex flex-col font-sans`}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 min-h-full flex flex-col">
          <Header />
          <main className="flex-1">{children}</main>
        </div>
        <Footer />
      </body>
    </html>
  );
}
