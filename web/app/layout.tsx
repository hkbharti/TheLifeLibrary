import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { api, ownerSession } from '../lib/owner';
import { getBooksForViewer, getHabitHeatmap, getHabitsForViewer } from '../lib/library';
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

export const metadata: Metadata = {
  metadataBase: new URL(process.env.HUB_WEB_URL || 'http://127.0.0.1:3000'),
  title: 'Hrishikesh Bharti — Java / Spring Boot / ML Portfolio & Knowledge Hub',
  description:
    'Software Developer specializing in Java, Spring Boot, CI/CD automation, and applied ML. Interactive portfolio, DSA vault, bookshelf, and consistency tracker.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let session: { csrf: string } | null = null;
  try {
    session = await ownerSession();
  } catch {
    session = null;
  }
  const isOwner = Boolean(session);
  const [booksResult, habitsResult, initialHeatmap] = await Promise.all([
    getBooksForViewer(isOwner),
    getHabitsForViewer(isOwner),
    getHabitHeatmap(isOwner),
  ]);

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
          initialBooks={booksResult.items}
          initialHabits={habitsResult.items}
          initialHeatmap={initialHeatmap}
          booksUnavailable={booksResult.unavailable}
          habitsUnavailable={habitsResult.unavailable}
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
