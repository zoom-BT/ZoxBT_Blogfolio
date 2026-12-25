'use client';

import { useEffect, useRef, useState } from 'react';
import type { DailyPoint } from '@/lib/analytics/dashboard-types';

const HEIGHT = 200;
const MARGIN = { top: 8, right: 8, bottom: 24, left: 36 };
const MAX_BAR = 24;
const RADIUS = 4;

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const fmtDay = (day: string, long = false) => (long ? longDayFormat : dayFormat).format(new Date(`${day}T00:00:00Z`));
const fmt = (n: number) => n.toLocaleString('fr-FR');

function niceMax(max: number): { top: number; step: number } {
  if (max <= 4) return { top: Math.max(4, max), step: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  return { top: Math.ceil(max / step) * step, step };
}

/** Column with a rounded top and a square base. */
function columnPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(RADIUS, w / 2, h);
  const b = y + h;
  return `M${x},${b}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${b}Z`;
}

export default function DailyChart({ points }: { points: DailyPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (points.length === 0 || points.every((p) => p.visitors === 0)) {
    return <p className="py-10 text-center text-sm text-[var(--text-secondary)]">Aucune visite sur cette période.</p>;
  }

  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
  const { top, step } = niceMax(Math.max(...points.map((p) => p.visitors)));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const band = plotW / points.length;
  const barW = Math.max(1, Math.min(MAX_BAR, band * 0.7, band - 2));
  const y = (v: number) => MARGIN.top + plotH - (v / top) * plotH;
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 70))));
  const hovered = hover !== null ? points[hover] : null;
  const tipLeft = hover !== null ? MARGIN.left + band * hover + band / 2 : 0;

  return (
    <div>
      <div ref={box} className="relative" onPointerLeave={() => setHover(null)}>
        <svg width={width} height={HEIGHT} role="img" aria-label="Visiteurs par jour" className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} stroke="var(--border-light)" strokeWidth={1} />
              <text x={MARGIN.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--text-secondary)">
                {fmt(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) => {
            const x = MARGIN.left + band * i + (band - barW) / 2;
            const h = (p.visitors / top) * plotH;
            return (
              <g key={p.day}>
                {h > 0 && (
                  <path
                    d={columnPath(x, y(p.visitors), barW, h)}
                    fill="var(--viz-series-1)"
                    opacity={hover === null || hover === i ? 1 : 0.55}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text x={MARGIN.left + band * i + band / 2} y={HEIGHT - 6} textAnchor="middle" fontSize={11} fill="var(--text-secondary)">
                    {fmtDay(p.day)}
                  </text>
                )}
                <rect
                  x={MARGIN.left + band * i}
                  y={MARGIN.top}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${fmtDay(p.day, true)} : ${fmt(p.visitors)} visiteurs, ${fmt(p.pageviews)} pages vues`}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="outline-none"
                />
              </g>
            );
          })}
        </svg>
        {hovered && (
          <div
            role="tooltip"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-[var(--border-light)] bg-[var(--bg-primary)] px-3 py-2 text-xs shadow-lg"
            style={{ left: Math.min(Math.max(tipLeft, 70), width - 70) }}
          >
            <div className="text-[var(--text-secondary)]">{fmtDay(hovered.day, true)}</div>
            <div className="mt-1 flex items-center gap-2">
              <span className="inline-block h-0.5 w-3 bg-[var(--viz-series-1)]" aria-hidden="true" />
              <strong className="text-sm">{fmt(hovered.visitors)}</strong>
              <span className="text-[var(--text-secondary)]">visiteurs</span>
            </div>
            <div className="mt-0.5 pl-5">
              <strong>{fmt(hovered.pageviews)}</strong> <span className="text-[var(--text-secondary)]">pages vues</span>
            </div>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-[var(--text-secondary)]">Voir les données</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="text-[var(--text-secondary)]">
                <th className="py-1 font-medium">Jour</th>
                <th className="py-1 text-right font-medium">Visiteurs</th>
                <th className="py-1 text-right font-medium">Pages vues</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.day} className="border-t border-[var(--border-light)]">
                  <td className="py-1">{fmtDay(p.day, true)}</td>
                  <td className="py-1 text-right">{fmt(p.visitors)}</td>
                  <td className="py-1 text-right">{fmt(p.pageviews)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
