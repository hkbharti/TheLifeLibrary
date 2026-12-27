'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Code2,
  Download,
  FileText,
  Flame,
  FlaskConical,
  FolderGit2,
  GraduationCap,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Plus,
  Search,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useHub } from './hub-provider';

const NAV_TABS = [
  { href: '/', label: 'Overview', ownerOnly: false, icon: LayoutGrid },
  { href: '/projects', label: 'Projects', ownerOnly: false, icon: FolderGit2 },
  { href: '/labs', label: 'Labs', ownerOnly: false, icon: FlaskConical },
  { href: '/vault', label: 'Vault', ownerOnly: false, icon: Code2 },
  { href: '/books', label: 'Books', ownerOnly: false, icon: BookOpen },
  { href: '/resume', label: 'Résumé', ownerOnly: false, icon: FileText },
  { href: '/review', label: 'Review', ownerOnly: true, icon: BarChart3 },
  { href: '/study', label: 'Study', ownerOnly: true, icon: GraduationCap },
  { href: '/habits', label: 'Habits', ownerOnly: true, icon: Flame },
  { href: '/journal', label: 'Journal', ownerOnly: true, icon: NotebookPen },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === 'light' || current === 'dark') {
      setTheme(current);
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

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
    <header className="sticky top-0 z-40 border-b border-hairline bg-obsidian/92 backdrop-blur-md print:hidden">
      <div className="mx-auto w-full max-w-[1680px] px-3.5 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-4">
          {/* Left: Monogram + Identity + Role Badge */}
          <Link href="/" className="group flex min-w-0 items-center gap-2 text-left sm:gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand/40 bg-brand/15 font-mono text-xs font-bold text-brand transition group-hover:border-brand group-hover:bg-brand/25">
              HB
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold tracking-tight text-ink">Hrishikesh Bharti</span>
              {isOwner ? (
                <span className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-mastery/40 bg-mastery/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-mastery">
                  <span className="h-1.5 w-1.5 rounded-full bg-mastery" />
                  ADMIN
                </span>
              ) : (
                <span className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-mastery/30 bg-mastery/10 px-2 py-0.5 text-[10px] font-medium text-mastery">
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
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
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

          {/* Right: Action Cluster */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Public-only Introduction Drawer Trigger (Desktop / Tablet) */}
            {!isOwner && (
              <button
                type="button"
                onClick={() => setBriefOpen(true)}
                className="hidden sm:inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand/40 bg-brand/15 px-2.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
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
              className="inline-flex h-8 w-8 sm:w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-surface sm:px-2.5 text-xs text-muted transition hover:border-brand/50 hover:bg-surfaceHover hover:text-ink"
              title="Search (Cmd+K)"
              aria-label="Open search"
            >
              <Search className="h-3.5 w-3.5 text-brand" />
              {!isOwner && <span className="hidden xl:inline">Search</span>}
              <kbd className="hidden sm:inline rounded border border-hairline bg-obsidian px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted">
                ⌘K
              </kbd>
            </button>

            {/* Primary Auth / Owner Action */}
            {isOwner ? (
              <button
                type="button"
                onClick={() => setAdminModal('habit')}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-2.5 sm:px-3 text-xs font-semibold text-brandInk shadow-sm transition hover:bg-brandHover hover:text-white active:scale-[0.99]"
                aria-label="Log New Entry"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log</span>
                <span className="hidden sm:inline">Entry</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-surface px-2.5 text-xs font-medium text-ink transition hover:border-brand/60 hover:text-brand"
                title="Owner Login (OIDC)"
              >
                <Lock className="h-3.5 w-3.5 text-brand" />
                <span className="hidden sm:inline">Owner</span>
                <span>Login</span>
              </Link>
            )}

            {/* Desktop-only Secondary Actions (moved into sleek mobile drawer on phones) */}
            {isOwner && (
              <a
                href="/api/owner/export"
                download
                className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-brand transition hover:border-brand/60 hover:bg-surfaceHover"
                title="Download Full Personal Backup (JSON)"
                aria-label="Download Full Personal Backup (JSON)"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setResumeOpen(true)}
              className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-mastery transition hover:border-mastery/50 hover:bg-surfaceHover"
              title="Resume / CV"
              aria-label="Open Resume / CV"
            >
              <FileText className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-muted transition hover:border-brand/50 hover:bg-surfaceHover hover:text-ink"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {isOwner && apiUrl && csrf && (
              <>
                <span className="hidden sm:block h-5 w-px bg-hairline" aria-hidden="true" />
                <form
                  method="post"
                  action="/logout"
                  onSubmit={() => {
                    try {
                      window.sessionStorage.removeItem('hub-tab-auth');
                    } catch {}
                  }}
                  className="hidden sm:block shrink-0"
                >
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

            {/* Mobile Menu Button (< sm) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex sm:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface text-ink transition hover:border-brand/50"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Quick-Actions Dropdown Sheet (< sm) */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-hairline/80 py-3 space-y-2 animate-view">
            <div className="flex items-center justify-between px-1 pb-1 text-[11px] text-muted">
              <span>{isOwner ? 'Owner Workspace (ADMIN)' : 'Public Portfolio Mode'}</span>
              <span className="inline-flex items-center gap-1 text-mastery font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-mastery" />
                Online
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {!isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setBriefOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-brand/35 bg-brand/15 px-3 py-2 text-xs font-semibold text-brand"
                >
                  <Zap className="h-3.5 w-3.5" />
                  30s Brief
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setResumeOpen(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
              >
                <FileText className="h-3.5 w-3.5 text-mastery" />
                Resume / CV
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-progress" /> : <Moon className="h-3.5 w-3.5 text-brand" />}
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>
              {isOwner && (
                <>
                  <a
                    href="/api/owner/export/workspace"
                    download
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-3 py-2 text-xs font-semibold text-brand"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Workspace .zip
                  </a>
                  <a
                    href="/api/owner/export"
                    download
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
                  >
                    <Download className="h-3.5 w-3.5 text-brand" />
                    Backup JSON
                  </a>
                </>
              )}
              {isOwner && apiUrl && csrf && (
                <form
                  method="post"
                  action="/logout"
                  onSubmit={() => {
                    try {
                      window.sessionStorage.removeItem('hub-tab-auth');
                    } catch {}
                  }}
                  className="col-span-2"
                >
                  <input type="hidden" name="_csrf" value={csrf} />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Icon+Label Segmented Nav Bar (only when multiple tabs exist) */}
        {visibleTabs.length > 1 && (
          <nav
            aria-label="Mobile Navigation"
            className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-hairline/70 py-2"
          >
            {visibleTabs.map((tab) => {
              const active = isActive(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-brand text-brandInk font-semibold shadow-sm'
                      : 'border border-transparent bg-surface/60 text-muted hover:border-hairline hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
