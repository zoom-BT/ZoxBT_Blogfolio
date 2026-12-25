import { UAParser } from 'ua-parser-js';
import { isbot } from 'isbot';

export type Device = 'mobile' | 'tablet' | 'desktop';

export function parseUserAgent(ua: string): { device: Device; os: string | null; browser: string | null } {
  const result = new UAParser(ua).getResult();
  const type = result.device.type;
  const device: Device = type === 'mobile' || type === 'tablet' ? type : 'desktop';
  return {
    device,
    os: result.os.name ?? null,
    browser: result.browser.name ?? null,
  };
}

export function isBot(ua: string | null): boolean {
  if (!ua || !ua.trim()) return true;
  return isbot(ua);
}
