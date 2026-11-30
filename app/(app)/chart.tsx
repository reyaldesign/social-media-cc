const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 });
export const fmt = (n: number | null) => (n === null ? "-" : compact.format(n));

type Layer = { name?: string; values: (number | null)[]; kind: "line" | "bar"; color: string };

const W = 700, H = 190, L = 46, R = 10, T = 10, B = 24;
const AXIS = "#6b6880"; // 5.3:1 on white, so axis text passes AA

const nums = (v: (number | null)[]) => v.filter((x): x is number => x !== null);

// Words for screen readers: what the chart shows, in numbers, since the picture itself is not readable.
function describe(label: string, days: string[], layers: Layer[]) {
  const parts = layers
    .filter((l) => l.name)
    .map((l) => {
      const v = nums(l.values);
      if (!v.length) return `${l.name}: no data`;
      return l.kind === "line"
        ? `${l.name} went from ${fmt(v[0])} to ${fmt(v[v.length - 1])}, high ${fmt(Math.max(...v))}, low ${fmt(Math.min(...v))}`
        : `${l.name} total ${fmt(v.reduce((a, b) => a + b, 0))} on ${v.length} days`;
    });
  return `${label}, ${days[0]} to ${days[days.length - 1]}. ${parts.join(". ")}`;
}

// Server-rendered SVG in Metricool's style: pale grid, lines with dots, soft bars.
// All line layers share one axis (shown on the left). Bar layers share a hidden axis of their own.
export default function Chart({ days, layers, label }: { days: string[]; layers: Layer[]; label: string }) {
  const x = (i: number) => L + (days.length === 1 ? (W - L - R) / 2 : (i / (days.length - 1)) * (W - L - R));
  const y = (v: number, lo: number, hi: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);

  const lines = layers.filter((l) => l.kind === "line");
  const bars = layers.filter((l) => l.kind === "bar");
  const all = lines.flatMap((l) => nums(l.values));
  let lo = all.length ? Math.min(...all) : 0;
  let hi = all.length ? Math.max(...all) : 1;
  if (lo === hi) {
    lo = lo - 1;
    hi = hi + 1;
  }
  const ticks = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4);
  const barMax = Math.max(1, ...bars.flatMap((b) => b.values.map((v) => v ?? 0)));
  const slot = (W - L - R) / Math.max(1, days.length);
  const barW = Math.max(3, Math.min(14, (slot * 0.7) / Math.max(1, bars.length)));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={describe(label, days, layers)}>
      {(lines.length ? ticks : [0, 0.5, 1].map((f) => f * barMax)).map((t, i) => {
        const yy = lines.length ? y(t, lo, hi) : y(t, 0, barMax);
        return (
          <g key={i} aria-hidden="true">
            <line x1={L} x2={W - R} y1={yy} y2={yy} stroke="#eef0f4" />
            {lines.length > 0 && (
              <text x={L - 8} y={yy + 3} textAnchor="end" fontSize="10" fill={AXIS}>
                {fmt(Math.round(t * 10) / 10)}
              </text>
            )}
          </g>
        );
      })}
      {bars.map((l, k) => {
        const dx = (k - (bars.length - 1) / 2) * barW;
        return l.values.map((v, i) =>
          v ? (
            <rect
              key={`${k}-${i}`}
              x={x(i) + dx - barW / 2}
              y={y(v, 0, barMax)}
              width={barW}
              height={H - B - y(v, 0, barMax)}
              fill={l.color}
              rx="1.5"
              opacity="0.9"
            />
          ) : null,
        );
      })}
      {lines.map((l, k) => (
        <g key={k}>
          <polyline
            fill="none"
            stroke={l.color}
            strokeWidth="1.6"
            strokeLinejoin="round"
            points={l.values.flatMap((v, i) => (v === null ? [] : [`${x(i)},${y(v, lo, hi)}`])).join(" ")}
          />
          {l.values.map((v, i) => (v === null ? null : <circle key={i} cx={x(i)} cy={y(v, lo, hi)} r="2.2" fill="#fff" stroke={l.color} strokeWidth="1.4" />))}
        </g>
      ))}
      {[0, Math.floor((days.length - 1) / 2), days.length - 1].map((i) => (
        <text key={i} x={x(i)} y={H - 7} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"} fontSize="10" fill={AXIS} aria-hidden="true">
          {new Date(days[i] + "T00:00:00Z").toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" })}
        </text>
      ))}
    </svg>
  );
}

// Donut with a legend, like Metricool's "Types" and "Views" cards. The legend already says each value in words.
export function Donut({ items, label }: { items: { label: string; value: number; color: string }[]; label: string }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const r = 52, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 py-2">
      <svg viewBox="0 0 140 140" className="h-36 w-36" role="img" aria-label={`${label}: ${items.map((i) => `${i.label} ${pct(i.value)}%`).join(", ") || "no data"}`}>
        <g transform="rotate(-90 70 70)">
          {total === 0 ? (
            <circle cx="70" cy="70" r={r} fill="none" stroke="#eef0f4" strokeWidth="20" />
          ) : (
            items.map((it) => {
              const len = (it.value / total) * c;
              const seg = <circle key={it.label} cx="70" cy="70" r={r} fill="none" stroke={it.color} strokeWidth="20" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />;
              offset += len;
              return seg;
            })
          )}
        </g>
      </svg>
      <ul className="space-y-1.5 text-xs text-zinc-600">
        {items.map((it) => (
          <li key={it.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} aria-hidden="true" />
            <span className="capitalize">{it.label}</span>
            <span className="text-zinc-500">{pct(it.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
