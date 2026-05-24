import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Providers from './providers';

const inter = Inter({ subsets: ['latin', 'cyrillic'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://careermind.uz'),
  title: {
    default: "CareerMind — AI bilan online kurslar",
    template: '%s | CareerMind',
  },
  description: "CareerMind — O'zbekistondagi eng zamonaviy AI ta'lim platformasi. Turk tili, dasturlash, dizayn va boshqa yo'nalishlarda professional kurslar. AI yordamchi bilan tezroq o'rganing.",
  keywords: [
    "online kurslar o'zbekiston", "ai ta'lim", "turk tili kursi",
    "online ta'lim", "careermind", "dasturlash kursi", "ai yordamchi",
    "онлайн курсы узбекистан", "онлайн обучение",
  ],
  authors: [{ name: 'CareerMind', url: 'https://careermind.uz' }],
  creator: 'CareerMind',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  openGraph: {
    type: 'website',
    locale: 'uz_UZ',
    alternateLocale: 'ru_RU',
    url: 'https://careermind.uz',
    siteName: 'CareerMind',
    title: "CareerMind — AI bilan online kurslar",
    description: "O'zbekistondagi AI ta'lim platformasi. Professional kurslar, AI yordamchi.",
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CareerMind' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "CareerMind — AI bilan online kurslar",
    description: "O'zbekistondagi AI ta'lim platformasi.",
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://careermind.uz',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className="h-full dark">
      <body className={`${inter.className} min-h-full flex flex-col antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
