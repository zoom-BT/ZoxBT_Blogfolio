'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/admin', label: 'Statistiques' },
  { href: '/admin/commentaires', label: 'Commentaires' },
];

export default function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections de l'administration" className="mx-auto max-w-6xl px-6">
      <ul className="-mb-px flex gap-6">
        {TABS.map((tab) => {
          const active = tab.href === '/admin' ? pathname === '/admin' || pathname.startsWith('/admin/article') : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-block border-b-2 pb-3 text-sm font-medium transition ${
                  active
                    ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
