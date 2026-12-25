import type { FilterKey } from './dashboard-query';
import type { Dimension } from './dashboard-types';

const countryNames = new Intl.DisplayNames(['fr'], { type: 'region' });

/** Readable name of a site path: page title when known, 'Accueil' for the home pages, else the path without its language. */
export function pathLabel(path: string, titles: Record<string, string>): string {
  if (path === '/fr' || path === '/en' || path === '/fr/' || path === '/en/') return 'Accueil';
  if (titles[path]) return titles[path];
  const stripped = path.replace(/^\/(fr|en)(?=\/)/, '');
  return stripped || path;
}

export function countryName(code: string | null): string {
  if (!code) return 'Inconnu';
  try {
    return countryNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function formatDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '-';
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total} s`;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  return seconds > 0 ? `${minutes} min ${seconds} s` : `${minutes} min`;
}

const SHARE_NAMES: Record<string, string> = { x: 'X', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' };

export function clickLabel(name: string, target: string | null): string {
  switch (name) {
    case 'cv_download': {
      const lang = target?.match(/_(FR|EN)\.pdf$/i)?.[1]?.toUpperCase();
      return lang ? `CV ${lang} ⬇` : 'CV ⬇';
    }
    case 'outbound': {
      if (!target) return 'Lien sortant';
      try {
        return new URL(target).hostname.replace(/^www\./, '');
      } catch {
        return target;
      }
    }
    case 'share':
      if (target === 'copy') return 'Lien copié';
      return `Partage ${SHARE_NAMES[target ?? ''] ?? target ?? ''}`.trim();
    case 'contact_submit':
      return 'Message envoyé';
    case 'lang_switch':
      return target ? `Langue ${target.toUpperCase()}` : 'Changement de langue';
    default:
      return name;
  }
}

/** Dimension of a ranking → filter it sets when a row is clicked. Outbound links are not filterable. */
export const DIMENSION_FILTER: Partial<Record<Dimension, FilterKey>> = {
  source: 'source',
  country: 'pays',
  city: 'ville',
  path: 'page',
  device: 'appareil',
  browser: 'navigateur',
  os: 'systeme',
  lang: 'langue',
  network: 'reseau',
};

const DEVICE_NAMES: Record<string, string> = { mobile: 'Mobile', tablet: 'Tablette', desktop: 'Ordinateur' };

export function deviceLabel(device: string): string {
  return DEVICE_NAMES[device] ?? device;
}

/** Readable form of a ranking value, by dimension. */
export function valueLabel(dim: Dimension, value: string, titles: Record<string, string>): string {
  switch (dim) {
    case 'country':
      return countryName(value);
    case 'path':
      return pathLabel(value, titles);
    case 'device':
      return deviceLabel(value);
    case 'outbound':
      return clickLabel('outbound', value);
    default:
      return value;
  }
}

/** Shown on admin pages when Supabase does not answer (free projects pause after a week without activity). */
export const UNREACHABLE_MESSAGE =
  'Impossible de joindre Supabase. Le projet est peut-être en pause : ouvrez supabase.com pour le relancer.';
