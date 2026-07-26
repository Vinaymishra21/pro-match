'use client';

import React from 'react';

// World → emoji + accent, mirrors the mobile app's PRISM identity.
// Identity accents only — values are always carried by the label + number next to them.
const PROF: Record<string, { emoji: string; color: string }> = {
  'Software Engineer': { emoji: '💻', color: '#5b8def' },
  Doctor: { emoji: '🩺', color: '#2dd4bf' },
  Teacher: { emoji: '📚', color: '#f4a261' },
  Lawyer: { emoji: '⚖️', color: '#8b5cf6' },
  Designer: { emoji: '🎨', color: '#ec4899' },
  'Marketing Specialist': { emoji: '📣', color: '#fbbf24' },
  Entrepreneur: { emoji: '🚀', color: '#e76f51' },
  'Finance Analyst': { emoji: '📈', color: '#34d399' },
  'Fitness & Sports': { emoji: '🏋️', color: '#22c55e' },
  Engineering: { emoji: '⚙️', color: '#64748b' },
  'Science & Research': { emoji: '🔬', color: '#06b6d4' },
  'Arts & Media': { emoji: '🎭', color: '#a855f7' },
  'Food & Hospitality': { emoji: '🍽️', color: '#f97316' },
  'Skilled Trades': { emoji: '🔧', color: '#b45309' },
  'Public Service': { emoji: '🏛️', color: '#0ea5e9' },
  'Sales & Retail': { emoji: '🛍️', color: '#d946ef' },
  Student: { emoji: '🎓', color: '#6366f1' },
  Homemaker: { emoji: '🏡', color: '#f43f5e' },
  Unemployed: { emoji: '🌱', color: '#84cc16' },
  Retired: { emoji: '🌅', color: '#d97706' },
  Other: { emoji: '🧩', color: '#6f7aa8' }
};

export function profMeta(p?: string) {
  return PROF[p || ''] || { emoji: '🧑‍💼', color: '#6f7aa8' };
}

export function ProfChip({ profession }: { profession?: string }) {
  if (!profession) return <span className="u-meta">—</span>;
  const m = profMeta(profession);
  return (
    <span className="chip-prof" style={{ boxShadow: `inset 0 0 0 1px ${m.color}44` }}>
      <span>{m.emoji}</span>
      {profession}
    </span>
  );
}

export function Avatar({ photo, name }: { photo?: string; name?: string }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="u-avatar" src={photo} alt={name || ''} />;
  }
  return <div className="u-avatar">{(name || '?').charAt(0).toUpperCase()}</div>;
}

export function Spinner() {
  return (
    <div className="center-state">
      <div className="spinner" />
    </div>
  );
}

export function EmptyState({ emoji, title, text }: { emoji: string; title: string; text?: string }) {
  return (
    <div className="center-state fade-in">
      <div>
        <div className="empty-emoji">{emoji}</div>
        <div className="empty-title">{title}</div>
        {text ? <div className="empty-text">{text}</div> : null}
      </div>
    </div>
  );
}

export function timeAgo(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return '—';
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- Charts (hand-rolled SVG, no chart lib) ----------

type Series = { label: string; color: string; points: { day: string; count: number }[] };

function fmtDay(day: string) {
  const d = new Date(day);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// Round a raw max up to a clean 1/2/5×10^k step so axis ticks are tidy numbers.
function niceStep(rawMax: number, ticks: number) {
  const target = Math.max(1, rawMax) / ticks;
  const p = Math.pow(10, Math.floor(Math.log10(target)));
  const f = target / p;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return Math.max(1, nf * p); // counts are integers — never show fractional ticks
}

// Multi-line area chart over a shared day axis, with crosshair + tooltip.
export function LineChart({ series, height = 220 }: { series: Series[]; height?: number }) {
  const W = 760;
  const H = height;
  const pad = { l: 40, r: 14, t: 14, b: 24 };
  const n = series[0]?.points.length || 0;
  const [hover, setHover] = React.useState<number | null>(null);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  const rawMax = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.count)));
  const ticks = 4;
  const step = niceStep(rawMax, ticks);
  const max = step * ticks;
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const x = (i: number) => pad.l + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => pad.t + innerH - (v / max) * innerH;

  const linePath = (pts: { count: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.count).toFixed(1)}`).join(' ');
  const areaPath = (pts: { count: number }[]) =>
    `${linePath(pts)} L ${x(n - 1).toFixed(1)} ${y(0)} L ${x(0).toFixed(1)} ${y(0)} Z`;

  const gridVals = Array.from({ length: ticks + 1 }, (_, i) => step * i);
  const labelEvery = Math.ceil(n / 7);

  function moveTo(clientX: number) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || n === 0) return;
    const vx = ((clientX - rect.left) / rect.width) * W;
    const i = Math.round(((vx - pad.l) / innerW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  }

  const tipPct = hover === null ? 0 : (x(hover) / W) * 100;
  const tipShift = tipPct < 15 ? '0%' : tipPct > 85 ? '-100%' : '-50%';

  return (
    <div className="chart-area">
      <div
        ref={wrapRef}
        className="chart-wrap"
        tabIndex={0}
        role="img"
        aria-label={series.map((s) => s.label).join(', ') + ' over time'}
        onPointerMove={(e) => moveTo(e.clientX)}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setHover((h) => Math.min(n - 1, (h ?? -1) + 1));
          if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? n) - 1));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet">
          {gridVals.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} />
              <text x={pad.l - 8} y={y(v) + 3} fontSize={10} fill="var(--text-mute)" textAnchor="end">
                {v.toLocaleString()}
              </text>
            </g>
          ))}
          {hover !== null ? (
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + innerH} stroke="var(--border-strong)" strokeWidth={1} />
          ) : null}
          {series.map((s, si) => (
            <g key={si}>
              <path d={areaPath(s.points)} fill={s.color} opacity={0.1} />
              <path d={linePath(s.points)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {hover !== null
            ? series.map((s, si) => (
                <circle
                  key={si}
                  cx={x(hover)}
                  cy={y(s.points[hover]?.count || 0)}
                  r={4.5}
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth={2}
                />
              ))
            : null}
          {series[0]?.points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text key={i} x={x(i)} y={H - 6} fontSize={10} fill="var(--text-mute)" textAnchor="middle">
                {fmtDay(p.day)}
              </text>
            ) : null
          )}
        </svg>
        {hover !== null && series[0]?.points[hover] ? (
          <div className="chart-tip" style={{ left: `${tipPct}%`, transform: `translateX(${tipShift})` }}>
            <div className="tip-day">{fmtDay(series[0].points[hover].day)}</div>
            {series.map((s) => (
              <div key={s.label} className="tip-row">
                <span className="tip-key" style={{ background: s.color }} />
                {s.label}
                <strong>{(s.points[hover]?.count || 0).toLocaleString()}</strong>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div className="legend">
        {series.map((s) => (
          <div key={s.label} className="legend-item">
            <span className="legend-dot" style={{ background: s.color }} />
            {s.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// Donut chart for categorical part-to-whole (≤ 6 segments).
export function Donut({ data, size = 150 }: { data: { label: string; value: number; color: string }[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - 12;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const GAP = 2.5; // surface gap between segments, in arc px
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={14} />
        {data.map((d, i) => {
          const frac = d.value / total;
          const dash = frac * circ;
          const visible = Math.max(dash - (data.length > 1 ? GAP : 0), 0.6);
          const el = (
            <circle
              key={i}
              className="donut-seg"
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={14}
              strokeDasharray={`${visible} ${circ - visible}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="butt"
            >
              <title>{`${d.label}: ${d.value.toLocaleString()} (${Math.round(frac * 100)}%)`}</title>
            </circle>
          );
          offset += dash;
          return el;
        })}
        <text x={cx} y={cy - 2} fontSize={22} fontWeight={700} fill="var(--text)" textAnchor="middle">
          {total.toLocaleString()}
        </text>
        <text x={cx} y={cy + 16} fontSize={10} fill="var(--text-mute)" textAnchor="middle">TOTAL</text>
      </svg>
      <div className="legend" style={{ flexDirection: 'column', gap: 8 }}>
        {data.map((d) => (
          <div key={d.label} className="legend-item">
            <span className="legend-dot" style={{ background: d.color }} />
            {d.label} · <strong style={{ color: 'var(--text)' }}>{d.value.toLocaleString()}</strong>
            <span style={{ color: 'var(--text-mute)' }}>({Math.round((d.value / total) * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Horizontal split/ratio bar with a legend that carries the values.
export function SplitBar({
  parts,
  fmt = (v: number) => v.toLocaleString()
}: {
  parts: { label: string; value: number; color: string }[];
  fmt?: (v: number) => string;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  return (
    <div>
      <div className="split-track">
        {shown.length === 0 ? (
          <div className="split-seg" style={{ flex: 1, background: 'var(--surface-2)' }} />
        ) : (
          shown.map((p) => (
            <div key={p.label} className="split-seg" style={{ flex: p.value, background: p.color }}>
              <span className="sr-only">{p.label}</span>
            </div>
          ))
        )}
      </div>
      <div className="split-legend">
        {parts.map((p) => (
          <div key={p.label} className="legend-item">
            <span className="legend-dot" style={{ background: p.color }} />
            {p.label} · <strong style={{ color: 'var(--text)' }}>{fmt(p.value)}</strong>
            {total > 0 ? <span style={{ color: 'var(--text-mute)' }}>({Math.round((p.value / total) * 100)}%)</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

// Trigger a CSV download from an array of objects.
export function downloadCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: any) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function fmtMoney(inr: number) {
  return '₹' + inr.toLocaleString('en-IN');
}
