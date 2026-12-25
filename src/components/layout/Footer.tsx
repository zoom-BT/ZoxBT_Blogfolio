import Link from 'next/link';
import { SITE_CONFIG } from '@/lib/constants';

export default function Footer({ locale }: { locale: string }) {
  const year = new Date().getFullYear();
  const t = locale === 'fr'
    ? { rights: 'Tous droits réservés', built: 'Construit avec', quick: 'Navigation', contact: 'Contact', privacy: 'Confidentialité' }
    : { rights: 'All rights reserved', built: 'Built with', quick: 'Navigation', contact: 'Contact', privacy: 'Privacy' };

  return (
    <footer className="border-t border-[var(--border-light)]" style={{ background: 'var(--bg-secondary)' }}>
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand */}
          <div>
            <Link href={`/${locale}`} className="mb-3 flex items-center gap-2 text-lg font-bold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--text-primary)] text-xs font-bold text-[var(--text-inverse)]">
                BT
              </span>
              <span className="text-[var(--text-primary)]">Balbino Tchoutzine</span>
            </Link>
            <p className="text-sm text-[var(--text-secondary)]">
              {SITE_CONFIG.author.bio[locale as 'fr' | 'en']}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--text-tertiary)]">{t.quick}</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Blog', href: '/blog' },
                { label: locale === 'fr' ? 'Recherche' : 'Research', href: '/research' },
                { label: 'Certifications', href: '/certifications' },
                { label: locale === 'fr' ? 'À propos' : 'About', href: '/about' },
                { label: 'Contact', href: '/contact' },
              ].map((link) => (
                <Link key={link.href} href={`/${locale}${link.href}`}
                  className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Social */}
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--text-tertiary)]">{t.contact}</h3>
            <div className="flex flex-col gap-2">
              <a href={SITE_CONFIG.social.github} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                GitHub
              </a>
              <a href={SITE_CONFIG.social.linkedin} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                LinkedIn
              </a>
              <a href={SITE_CONFIG.social.twitter} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                X (Twitter)
              </a>
              <a href={`mailto:${SITE_CONFIG.author.email}`}
                className="flex items-center gap-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                {SITE_CONFIG.author.email}
              </a>
              <div className="flex items-center gap-3 pt-1">
                <a href="/cv/Tchoutzine_Balbino_CV_Research_FR.pdf" target="_blank" rel="noopener noreferrer"
                  className="text-sm text-[var(--text-secondary)] underline underline-offset-2 transition-colors hover:text-[var(--text-primary)]">
                  CV FR
                </a>
                <a href="/cv/Tchoutzine_Balbino_CV_Research_EN.pdf" target="_blank" rel="noopener noreferrer"
                  className="text-sm text-[var(--text-secondary)] underline underline-offset-2 transition-colors hover:text-[var(--text-primary)]">
                  CV EN
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[var(--border-light)] pt-6 text-xs text-[var(--text-tertiary)] sm:flex-row">
          <p>&copy; {year} {SITE_CONFIG.author.name}. {t.rights}.</p>
          <Link href={`/${locale}/privacy`} className="underline underline-offset-2 transition-colors hover:text-[var(--text-primary)]">
            {t.privacy}
          </Link>
          <p>{t.built} <span className="font-medium text-[var(--text-primary)]">Next.js</span> &amp; <span className="font-medium text-[var(--text-primary)]">Vercel</span></p>
        </div>
      </div>
    </footer>
  );
}
