/** Google photo, or a circle with the first letter of the name. */
export default function Avatar({ name, url, size = 36 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size };
  if (url) {
    return (
      // A plain img: Google photos are small and need no optimisation, and no-referrer avoids Google refusing them.
      <img src={url} alt="" referrerPolicy="no-referrer" loading="lazy" className="shrink-0 rounded-full object-cover" style={style} />
    );
  }
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?';
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-[var(--bg-tertiary)] text-sm font-bold text-[var(--text-secondary)]"
      style={style}
    >
      {initial}
    </span>
  );
}
