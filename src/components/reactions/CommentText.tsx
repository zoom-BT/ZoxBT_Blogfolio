import { splitLinks } from '@/lib/reactions/linkify';

/** A comment's text as React elements: links are made from http(s) addresses only, nothing is parsed as HTML. */
export default function CommentText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-line break-words text-[var(--text-primary)]">
      {splitLinks(text).map((segment, index) =>
        segment.type === 'link' ? (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="nofollow ugc noopener noreferrer"
            className="text-[var(--accent-blue)] underline underline-offset-2 hover:no-underline"
          >
            {segment.value}
          </a>
        ) : (
          <span key={index}>{segment.value}</span>
        ),
      )}
    </p>
  );
}
