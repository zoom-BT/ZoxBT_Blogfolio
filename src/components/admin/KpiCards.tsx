export interface KpiItem {
  label: string;
  value: string;
}

export function formatCount(n: number): string {
  return n.toLocaleString('fr-FR');
}

export default function KpiCards({ items }: { items: KpiItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-[var(--border-light)] p-4">
          <dt className="text-sm text-[var(--text-secondary)]">{item.label}</dt>
          <dd className="mt-1 text-3xl font-bold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
