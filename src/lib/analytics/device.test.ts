import { describe, expect, it } from 'vitest';
import { isBot, parseUserAgent } from './device';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A146P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('parseUserAgent', () => {
  it('iPhone', () => {
    const r = parseUserAgent(IPHONE);
    expect(r.device).toBe('mobile');
    expect(r.os).toBe('iOS');
    expect(r.browser).toMatch(/Safari/);
  });

  it('iPad', () => {
    expect(parseUserAgent(IPAD).device).toBe('tablet');
  });

  it('Windows', () => {
    const r = parseUserAgent(WIN);
    expect(r).toMatchObject({ device: 'desktop', os: 'Windows' });
    expect(r.browser).toMatch(/Chrome/);
  });

  it('Android', () => {
    expect(parseUserAgent(ANDROID)).toMatchObject({ device: 'mobile', os: 'Android' });
  });
});

describe('isBot', () => {
  it('Googlebot est un robot', () => {
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
  });

  it('aperçu de lien Facebook est un robot', () => {
    expect(isBot('facebookexternalhit/1.1')).toBe(true);
  });

  it('aperçu de lien WhatsApp est un robot', () => {
    expect(isBot('WhatsApp/2.23.20.0 A')).toBe(true);
  });

  it('navigateur vide ou absent est un robot', () => {
    expect(isBot('')).toBe(true);
    expect(isBot(null)).toBe(true);
  });

  it('un iPhone n’est pas un robot', () => {
    expect(isBot(IPHONE)).toBe(false);
  });
});
