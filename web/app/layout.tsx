import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { api, ownerSession } from '../lib/owner';
import { education, profileLinks, skillGroups } from '../lib/portfolio';
import { HubProvider } from '../components/hub-provider';
import SiteHeader from '../components/site-header';
import SiteFooter from '../components/site-footer';
import HubModals from '../components/hub-modals';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0c1016' },
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
  ],
};

const siteUrl = process.env.HUB_WEB_URL || profileLinks.website;
const siteTitle = 'Hrishikesh Bharti — Java 21 / Spring Boot / Full-Stack Portfolio & Knowledge Hub';
const siteDescription =
  'Software Developer (TCS) specializing in Java 21, Spring Boot 4, PostgreSQL 16, CI/CD automation, and applied ML. Interactive architecture blueprints, live CPU Scheduling Visualizer, DSA vault, and curated bookshelf.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'TheLifeLibrary',
  title: siteTitle,
  description: siteDescription,
  authors: [{ name: 'Hrishikesh Bharti', url: profileLinks.github }],
  creator: 'Hrishikesh Bharti',
  keywords: [
    'Hrishikesh Bharti',
    'Java Software Engineer',
    'Spring Boot',
    'PostgreSQL',
    'Full-Stack Portfolio',
    'System Design',
    'CI/CD',
    'Docker',
    'Next.js',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'TheLifeLibrary — Hrishikesh Bharti',
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Hrishikesh Bharti — Java / Spring Boot / Full-Stack Engineering Portfolio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: ['/opengraph-image'],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'LifeLibrary',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

const personJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      name: 'Hrishikesh Bharti',
      jobTitle: 'Associate Software Engineer (Java / Spring Boot)',
      url: siteUrl,
      email: `mailto:${profileLinks.email}`,
      sameAs: [profileLinks.github, profileLinks.linkedin],
      worksFor: {
        '@type': 'Organization',
        name: 'Tata Consultancy Services',
      },
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: education.institution,
      },
      knowsAbout: skillGroups.flatMap((g) => g.items),
    },
    {
      '@type': 'WebSite',
      name: 'TheLifeLibrary',
      url: siteUrl,
      description: siteDescription,
      author: {
        '@type': 'Person',
        name: 'Hrishikesh Bharti',
      },
    },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let session: { csrf: string } | null = null;
  try {
    session = await ownerSession();
  } catch {
    session = null;
  }
  const isOwner = Boolean(session);

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try { const t = localStorage.getItem('hub-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch {}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-obsidian text-ink selection:bg-brand/25 selection:text-ink">
        <a
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-xs focus:text-ink"
          href="#content"
        >
          Skip to content
        </a>
        <HubProvider
          initialAuthenticated={isOwner}
          initialCsrf={session?.csrf ?? null}
          apiUrl={api ?? null}
        >
          <SiteHeader />
          <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
            {children}
          </main>
          <SiteFooter />
          <HubModals />
        </HubProvider>
      </body>
    </html>
  );
}
