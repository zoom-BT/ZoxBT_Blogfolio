import type { Metadata } from 'next';
import { ThemeProvider } from 'next-themes';
import '../globals.css';
import './admin.css';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="font-sans antialiased bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <ThemeProvider attribute="class" defaultTheme="light" storageKey="portfolio-theme" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
