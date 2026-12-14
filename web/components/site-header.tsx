'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  Lock,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useHub } from './hub-provider';

const NAV_TABS = [
  { href: '/', label: 'Overview', ownerOnly: false },
  { href: '/projects', label: 'Projects', ownerOnly: true },
  { href: '/vault', label: 'Vault', ownerOnly: true },
  { href: '/books', label: 'Bookshelf', ownerOnly: true },
  { href: '/habits', label: 'Habits', ownerOnly: true },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const {
    csrf,
    apiUrl,
    isOwner,
    setBriefOpen,
    setCommandOpen,
    setResumeOpen,
    setAdminModal,
  } = useHub();

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === 'light' || current === 'dark') {
      setTheme(current);
    }
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('hub-theme', next);
    } catch {}
  }

  const visibleTabs = NAV_TABS.filter((t) => !t.ownerOnly || isOwner);

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-obsidian/90 backdrop-blur-md print:hidden">
      <div className="mx-auto w-full max-w-[1680px] px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Left: Monogram + Identity + Role Badge */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5 text-left">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand/40 bg-brand/15 font-mono text-xs font-bold text-brand transition group-hover:border-brand group-hover:bg-brand/25">
              HB
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-sm font-semibold tracking-tight text-ink">Hrishikesh Bharti</span>
              {isOwner ? (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-mastery/40 bg-mastery/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                  <span className="h-1.5 w-1.5 rounded-full bg-mastery" />
                  ADMIN
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-medium text-mastery">
                  <span className="h-1.5 w-1.5 rounded-full bg-mastery" />
                  ONLINE
                </span>
              )}
            </div>
          </Link>

          {/* Center: Segmented Navigation Tabs (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex shrink-0 items-center gap-1 rounded-xl border border-hairline bg-surface/80 p-1"
          >
            {visibleTabs.map((tab) => {
              const active = isActive(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-brand text-brandInk font-semibold shadow-sm'
                      : 'text-muted hover:bg-surfaceHover hover:text-ink'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Clean Single-Row Action Cluster */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Public-only Introduction Drawer Trigger */}
            {!isOwner && (
              <button
                type="button"
                onClick={() => setBriefOpen(true)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand/40 bg-brand/15 px-2 sm:px-2.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
                title="Open 30-Second Recruiter Brief"
                aria-label="Open 30-Second Recruiter Brief"
              >
                <Zap className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Introduction</span>
              </button>
            )}

            {/* Search ⌘K */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-surface px-2.5 text-xs text-muted transition hover:border-brand/50 hover:bg-surfaceHover hover:text-ink"
              title="Semantic Search (Cmd+K)"
            >
              <Search className="h-3.5 w-3.5 text-brand" />
              {!isOwner && <span className="hidden xl:inline">Search</span>}
              <kbd className="rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted">
                ⌘K
              </kbd>
            </button>

            {/* Primary Auth / Owner Action */}
            {isOwner ? (
              <button
                type="button"
                onClick={() => setAdminModal('dsa')}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white active:scale-[0.99]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log Entry</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-obsidian px-2.5 text-xs font-medium text-muted transition hover:border-brand/60 hover:text-ink"
                title="Owner Login (Keycloak OIDC)"
              >
                <Lock className="h-3.5 w-3.5 text-brand" />
                <span className="hidden sm:inline">Owner Login</span>
              </Link>
            )}

            {/* Resume / CV Icon Button */}
            <button
              type="button"
              onClick={() => setResumeOpen(true)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-mastery transition hover:border-mastery/50 hover:bg-surfaceHover"
              title="Resume / CV"
              aria-label="Open Resume / CV"
            >
              <FileText className="h-3.5 w-3.5" />
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-muted transition hover:border-brand/50 hover:bg-surfaceHover hover:text-ink"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {/* Owner Logout */}
            {isOwner && apiUrl && csrf && (
              <>
                <span className="hidden sm:block h-5 w-px bg-hairline" aria-hidden="true" />
                <form method="post" action={`${apiUrl}/logout`} className="shrink-0">
                  <input type="hidden" name="_csrf" value={csrf} />
                  <button
                    type="submit"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-obsidian px-2.5 text-xs font-medium text-muted transition hover:border-rose-500/50 hover:text-rose-400"
                    title="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Logout</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Horizontal Scrollable Tabs (only when multiple tabs exist) */}
        {visibleTabs.length > 1 && (
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-hairline/70 py-2">
            {visibleTabs.map((tab) => {
              const active = isActive(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-brand text-brandInk font-semibold shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
