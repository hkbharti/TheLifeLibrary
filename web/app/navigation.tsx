'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Overview' },
  { href: '/projects', label: 'Projects' },
  { href: '/vault', label: 'Knowledge Vault' },
  { href: '/books', label: 'Bookshelf' },
  { href: '/habits', label: 'Habits' },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="site-nav" aria-label="Primary navigation">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : pathname.startsWith(href + '/') ? 'location' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
