import { describe, expect, it } from 'vitest';
import { clickLabel, countryName, deviceLabel, formatDuration, pathLabel, valueLabel } from './labels';

describe('pathLabel', () => {
  it('accueil', () => {
    expect(pathLabel('/fr', {})).toBe('Accueil');
    expect(pathLabel('/en', {})).toBe('Accueil');
  });

  it('titre connu', () => {
    expect(pathLabel('/en/blog/x', { '/en/blog/x': 'Titre' })).toBe('Titre');
  });

  it('sinon le chemin sans la langue', () => {
    expect(pathLabel('/fr/projects', {})).toBe('/projects');
  });
});

describe('countryName', () => {
  it('code connu en français', () => {
    expect(countryName('CM')).toBe('Cameroun');
  });

  it('absent → Inconnu', () => {
    expect(countryName(null)).toBe('Inconnu');
  });
});

describe('formatDuration', () => {
  it('minutes et secondes', () => {
    expect(formatDuration(130000)).toBe('2 min 10 s');
    expect(formatDuration(45000)).toBe('45 s');
    expect(formatDuration(null)).toBe('-');
  });
});

describe('clickLabel', () => {
  it('libellés des clics', () => {
    expect(clickLabel('cv_download', 'Tchoutzine_Balbino_CV_Research_FR.pdf')).toBe('CV FR ⬇');
    expect(clickLabel('outbound', 'https://github.com/zoom-BT')).toBe('github.com');
    expect(clickLabel('share', 'whatsapp')).toBe('Partage WhatsApp');
    expect(clickLabel('contact_submit', null)).toBe('Message envoyé');
    expect(clickLabel('lang_switch', 'en')).toBe('Langue EN');
  });
});

describe('deviceLabel', () => {
  it('types d’appareil en français', () => {
    expect(deviceLabel('mobile')).toBe('Mobile');
    expect(deviceLabel('tablet')).toBe('Tablette');
    expect(deviceLabel('desktop')).toBe('Ordinateur');
    expect(deviceLabel('autre')).toBe('autre');
  });
});

describe('valueLabel', () => {
  it('libellé selon la dimension', () => {
    expect(valueLabel('country', 'CM', {})).toBe('Cameroun');
    expect(valueLabel('path', '/fr/blog/x', { '/fr/blog/x': 'Titre' })).toBe('Titre');
    expect(valueLabel('device', 'desktop', {})).toBe('Ordinateur');
    expect(valueLabel('outbound', 'https://www.linkedin.com/in/x', {})).toBe('linkedin.com');
    expect(valueLabel('source', 'LinkedIn', {})).toBe('LinkedIn');
  });
});
