import type { Metadata } from 'next';
import Link from 'next/link';
import Navigation from './navigation';
import HeaderActions from './header-actions';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hrishikesh Bharti | Engineering & learning',
  description: 'Projects, engineering notes, reading and deliberate practice.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try { const theme = localStorage.getItem('hub-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; } catch {}" }} />
      </head>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <header className="site-header">
          <div className="header-inner">
            <div className="header-top">
              <Link className="identity" href="/">
                <span className="monogram" aria-hidden="true">HB</span>
                <span>Hrishikesh Bharti</span>
                <span className="portfolio-badge">Portfolio</span>
              </Link>
              <HeaderActions />
            </div>
            <Navigation />
          </div>
        </header>
        <main id="content" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
