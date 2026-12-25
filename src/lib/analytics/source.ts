export const SITE_HOSTS: string[] = ['zoxbt.is-a.dev', 'localhost', '127.0.0.1'];
export const INTERNAL_SOURCE = 'Interne';
const DIRECT_SOURCE = 'Direct';

/** Values of ?ref= or ?utm_source= that map to a known source label. */
const KNOWN_PARAMS: Record<string, string> = {
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
  google: 'Google',
  github: 'GitHub',
  x: 'X',
  twitter: 'X',
  facebook: 'Facebook',
  zindi: 'Zindi',
  cv: 'CV',
};

/** Referrer domains (matched on the host or as a parent domain) and their label. */
const KNOWN_HOSTS: [string, string][] = [
  ['linkedin.com', 'LinkedIn'],
  ['lnkd.in', 'LinkedIn'],
  ['com.linkedin.android', 'LinkedIn'],
  ['bing.com', 'Bing'],
  ['duckduckgo.com', 'DuckDuckGo'],
  ['whatsapp.com', 'WhatsApp'],
  ['wa.me', 'WhatsApp'],
  ['com.whatsapp', 'WhatsApp'],
  ['facebook.com', 'Facebook'],
  ['fb.com', 'Facebook'],
  ['instagram.com', 'Instagram'],
  ['t.co', 'X'],
  ['x.com', 'X'],
  ['twitter.com', 'X'],
  ['github.com', 'GitHub'],
  ['zindi.africa', 'Zindi'],
  ['youtube.com', 'YouTube'],
  ['youtu.be', 'YouTube'],
];

function hostOf(referrer: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).host.toLowerCase();
    return host || null;
  } catch {
    return null;
  }
}

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function isGoogle(host: string): boolean {
  return /(^|\.)google\.[a-z.]+$/.test(host);
}

function labelForParam(value: string): string {
  const key = value.trim().toLowerCase();
  return KNOWN_PARAMS[key] ?? key;
}

export function classifySource(input: {
  referrer: string | null;
  utmSource: string | null;
  ref: string | null;
  siteHosts: string[];
}): { source: string; referrerHost: string | null } {
  const referrerHost = hostOf(input.referrer);

  if (input.ref?.trim()) return { source: labelForParam(input.ref), referrerHost };
  if (input.utmSource?.trim()) return { source: labelForParam(input.utmSource), referrerHost };
  if (!referrerHost) return { source: DIRECT_SOURCE, referrerHost: null };

  if (input.siteHosts.some((h) => h.toLowerCase() === referrerHost)) {
    return { source: INTERNAL_SOURCE, referrerHost };
  }
  if (isGoogle(referrerHost)) return { source: 'Google', referrerHost };
  const known = KNOWN_HOSTS.find(([domain]) => matchesDomain(referrerHost, domain));
  return { source: known ? known[1] : referrerHost, referrerHost };
}
