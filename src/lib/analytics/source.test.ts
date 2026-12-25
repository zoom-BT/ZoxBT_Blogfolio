import { describe, expect, it } from 'vitest';
import { classifySource } from './source';

const site = ['zoxbt.is-a.dev', 'localhost', 'blogfolio-git-x.vercel.app'];
const c = (referrer: string | null, utmSource: string | null = null, ref: string | null = null) =>
  classifySource({ referrer, utmSource, ref, siteHosts: site });

describe('classifySource', () => {
  it.each([
    ['https://www.linkedin.com/feed/', 'LinkedIn', 'www.linkedin.com'],
    ['https://lnkd.in/abc', 'LinkedIn', 'lnkd.in'],
    ['android-app://com.linkedin.android/', 'LinkedIn', 'com.linkedin.android'],
    ['https://www.google.cm/', 'Google', 'www.google.cm'],
    ['https://www.bing.com/', 'Bing', 'www.bing.com'],
    ['https://duckduckgo.com/', 'DuckDuckGo', 'duckduckgo.com'],
    ['https://web.whatsapp.com/', 'WhatsApp', 'web.whatsapp.com'],
    ['android-app://com.whatsapp/', 'WhatsApp', 'com.whatsapp'],
    ['https://l.facebook.com/l.php', 'Facebook', 'l.facebook.com'],
    ['https://l.instagram.com/', 'Instagram', 'l.instagram.com'],
    ['https://t.co/xyz', 'X', 't.co'],
    ['https://github.com/zoom-BT', 'GitHub', 'github.com'],
    ['https://zindi.africa/users/x', 'Zindi', 'zindi.africa'],
    ['https://www.youtube.com/watch?v=1', 'YouTube', 'www.youtube.com'],
    ['https://medium.com/@someone', 'medium.com', 'medium.com'],
    ['https://zoxbt.is-a.dev/fr/blog', 'Interne', 'zoxbt.is-a.dev'],
    ['https://blogfolio-git-x.vercel.app/fr', 'Interne', 'blogfolio-git-x.vercel.app'],
  ])('référent %s → %s', (referrer, source, referrerHost) => {
    expect(c(referrer)).toEqual({ source, referrerHost });
  });

  it('sans référent → Direct', () => {
    expect(c(null)).toEqual({ source: 'Direct', referrerHost: null });
  });

  it('référent illisible → Direct', () => {
    expect(c('pas une url')).toEqual({ source: 'Direct', referrerHost: null });
  });

  it('ref=cv l’emporte sur le référent', () => {
    expect(c('https://www.google.com/', null, 'cv')).toEqual({ source: 'CV', referrerHost: 'www.google.com' });
  });

  it('utm_source=linkedin → LinkedIn', () => {
    expect(c(null, 'linkedin').source).toBe('LinkedIn');
  });

  it('utm_source inconnu gardé en minuscules', () => {
    expect(c(null, 'Newsletter').source).toBe('newsletter');
  });
});
