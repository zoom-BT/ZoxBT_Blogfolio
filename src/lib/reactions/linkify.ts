export type Segment = { type: 'text'; value: string } | { type: 'link'; value: string; href: string };

const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi;
const TRAILING = '.,;:!?)';

function count(text: string, char: string): number {
  return text.split(char).length - 1;
}

/** Drops trailing punctuation, except a ')' that closes a '(' of the link itself. */
function trimLink(link: string): string {
  let end = link.length;
  while (end > 0 && TRAILING.includes(link[end - 1])) {
    const candidate = link.slice(0, end);
    if (link[end - 1] === ')' && count(candidate, '(') >= count(candidate, ')')) break;
    end -= 1;
  }
  return link.slice(0, end);
}

/**
 * Cuts a comment into plain text and http(s) links, to be rendered as React elements.
 * Nothing here is ever turned into HTML, and no other scheme becomes a link.
 */
export function splitLinks(text: string): Segment[] {
  const segments: Segment[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const last = segments[segments.length - 1];
    if (last?.type === 'text') last.value += value;
    else segments.push({ type: 'text', value });
  };

  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const start = match.index ?? 0;
    const link = trimLink(match[0]);
    if (!/^https?:\/\/[^/]/i.test(link)) continue;
    pushText(text.slice(cursor, start));
    segments.push({ type: 'link', value: link, href: link });
    cursor = start + link.length;
  }
  pushText(text.slice(cursor));
  return segments;
}
