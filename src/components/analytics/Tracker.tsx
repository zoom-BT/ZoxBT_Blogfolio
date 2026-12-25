'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  classifyLinkClick,
  getEntryContext,
  isTrackingDisabled,
  newPageviewId,
  send,
  setCurrentPageview,
  shouldSendPageview,
  trackClick,
} from '@/lib/analytics/client';
import { CLICK_NAMES, type ClickName } from '@/lib/analytics/types';

interface PageState {
  id: string;
  visibleMs: number;
  visibleSince: number | null;
  maxScroll: number;
}

function scrollPercent(): number {
  const height = document.documentElement.scrollHeight;
  if (height <= 0) return 100;
  return Math.min(100, ((window.scrollY + window.innerHeight) / height) * 100);
}

/** Sends page views, time on page, scroll depth and key clicks. Renders nothing; never shows an error. */
export default function Tracker() {
  const pathname = usePathname();
  const prevPath = useRef<string | null>(null);
  const page = useRef<PageState | null>(null);

  useEffect(() => {
    const flushEngagement = () => {
      const p = page.current;
      if (!p) return;
      const running = p.visibleSince !== null ? performance.now() - p.visibleSince : 0;
      send({
        type: 'engagement',
        pageviewId: p.id,
        durationMs: Math.round(p.visibleMs + running),
        scrollPct: Math.round(p.maxScroll),
      });
    };

    const onVisibility = () => {
      const p = page.current;
      if (!p) return;
      if (document.visibilityState === 'hidden') {
        if (p.visibleSince !== null) p.visibleMs += performance.now() - p.visibleSince;
        p.visibleSince = null;
        flushEngagement();
      } else if (p.visibleSince === null) {
        p.visibleSince = performance.now();
      }
    };

    const onScroll = () => {
      const p = page.current;
      if (p) p.maxScroll = Math.max(p.maxScroll, scrollPercent());
    };

    const onClick = (event: MouseEvent) => {
      if (event.type === 'auxclick' && event.button !== 1) return;
      try {
        if (isTrackingDisabled(window.location.pathname)) return;
        const el = event.target instanceof Element ? event.target : null;
        if (!el) return;
        const tracked = el.closest<HTMLElement>('[data-track]');
        if (tracked) {
          const name = tracked.dataset.track;
          if (name && CLICK_NAMES.includes(name as ClickName)) trackClick(name as ClickName, tracked.dataset.trackTarget ?? null);
          return;
        }
        const link = el.closest<HTMLAnchorElement>('a[href]');
        if (!link) return;
        const click = classifyLinkClick(link.href, window.location.origin);
        if (click) trackClick(click.name, click.target);
      } catch {
        // Tracking never breaks a click.
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushEngagement);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onClick, true);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushEngagement);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('auxclick', onClick, true);
      flushEngagement();
    };
  }, []);

  useEffect(() => {
    if (!pathname || prevPath.current === pathname) return;
    try {
      if (isTrackingDisabled(pathname)) {
        prevPath.current = pathname;
        page.current = null;
        return;
      }

      const p = page.current;
      if (p) {
        const running = p.visibleSince !== null ? performance.now() - p.visibleSince : 0;
        send({ type: 'engagement', pageviewId: p.id, durationMs: Math.round(p.visibleMs + running), scrollPct: Math.round(p.maxScroll) });
      }

      if (shouldSendPageview(prevPath.current, pathname)) {
        const id = newPageviewId();
        const ctx = getEntryContext(pathname);
        setCurrentPageview(id, ctx);
        page.current = {
          id,
          visibleMs: 0,
          visibleSince: document.visibilityState === 'visible' ? performance.now() : null,
          maxScroll: scrollPercent(),
        };
        send({ type: 'pageview', pageviewId: id, ...ctx });
      }
      prevPath.current = pathname;
    } catch {
      // Tracking never breaks navigation.
    }
  }, [pathname]);

  return null;
}
