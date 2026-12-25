/**
 * Daily visitor fingerprint: SHA-256 of a salt that changes every day, the IP and the user agent.
 * The IP is only an input here; it is never stored.
 */
export async function visitorHash(salt: string, ip: string, ua: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}|${ip}|${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** UTC calendar day, 'YYYY-MM-DD', used to pick the daily salt. */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
