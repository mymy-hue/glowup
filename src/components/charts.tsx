"use client";
import { useState } from "react";

type Pt = { label: string; value: number | null; tip?: string };
const W = 560, H = 200, PAD = { l: 36, r: 12, t: 14, b: 26 };

function scale(points: Pt[], target?: number, zero = false) {
  const vals = points.map((p) => p.value).filter((v): v is number => v != null);
  if (target != null) vals.push(target);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (zero) lo = 0;
  if (hi === lo) { hi += 1; lo = zero ? 0 : lo - 1; }
  const pad = (hi - lo) * 0.12;
  hi += pad; if (!zero) lo -= pad;
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  return { y, ticks };
}

function fmt(n: number) { return Math.abs(n) >= 100 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, ""); }

function Axis({ ticks, y, points, x }: { ticks: number[]; y: (v: number) => number; points: Pt[]; x: (i: number) => number }) {
  const every = Math.ceil(points.length / 7);
  return (
    <g fontSize="10" fill="#a8968a">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#ebdfd0" strokeDasharray={i === 0 ? "" : "2 4"} />
          <text x={PAD.l - 6} y={y(t) + 3} textAnchor="end">{fmt(t)}</text>
        </g>
      ))}
      {points.map((p, i) => (i % every === 0 || i === points.length - 1) && (
        <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{p.label}</text>
      ))}
    </g>
  );
}

export function LineChart({ points, unit = "", target, color = "#7d3a4a" }: { points: Pt[]; unit?: string; target?: number; color?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const has = points.some((p) => p.value != null);
  if (!has) return null;
  const { y, ticks } = scale(points, target);
  const x = (i: number) => PAD.l + (points.length === 1 ? (W - PAD.l - PAD.r) / 2 : (i / (points.length - 1)) * (W - PAD.l - PAD.r));
  const segs: string[] = [];
  let cur = "";
  points.forEach((p, i) => {
    if (p.value == null) { if (cur) segs.push(cur); cur = ""; return; }
    cur += `${cur ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  });
  if (cur) segs.push(cur);
  const h = hover != null ? points[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseLeave={() => setHover(null)}>
        <Axis ticks={ticks} y={y} points={points} x={x} />
        {target != null && <line x1={PAD.l} x2={W - PAD.r} y1={y(target)} y2={y(target)} stroke="#c9979a" strokeDasharray="5 5" />}
        {segs.map((d, i) => <path key={i} d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        {points.map((p, i) => p.value != null && (
          <circle key={i} cx={x(i)} cy={y(p.value)} r={hover === i ? 5 : 3.5} fill={color} stroke="#fbf7f1" strokeWidth="2" />
        ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="#a8968a" strokeDasharray="2 3" />}
        {points.map((_, i) => (
          <rect key={i} x={x(i) - (W / points.length) / 2} y={0} width={W / points.length} height={H} fill="transparent"
            onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
        ))}
      </svg>
      {h && h.value != null && (
        <div className="pointer-events-none absolute top-0 rounded-xl bg-ink px-2.5 py-1 text-xs text-ivory shadow"
          style={{ left: `${(x(hover!) / W) * 100}%`, transform: "translateX(-50%)" }}>
          {h.tip ?? h.label}: <b>{fmt(h.value)}{unit}</b>
        </div>
      )}
    </div>
  );
}

export function BarChart({ points, unit = "", target, color = "#c9979a", maxBarWidth = 22 }: { points: Pt[]; unit?: string; target?: number; color?: string; maxBarWidth?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!points.some((p) => p.value)) return null;
  const { y, ticks } = scale(points, target, true);
  const band = (W - PAD.l - PAD.r) / points.length;
  const bw = Math.min(maxBarWidth, band - 2);
  const x = (i: number) => PAD.l + band * i + band / 2;
  const h = hover != null ? points[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" onMouseLeave={() => setHover(null)}>
        <Axis ticks={ticks} y={y} points={points} x={x} />
        {points.map((p, i) => {
          if (!p.value) return null;
          const top = y(p.value), base = y(0);
          const r = Math.min(4, bw / 2, base - top);
          return (
            <path key={i} d={`M${x(i) - bw / 2},${base} V${top + r} q0,-${r} ${r},-${r} H${x(i) + bw / 2 - r} q${r},0 ${r},${r} V${base} Z`}
              fill={color} opacity={hover == null || hover === i ? 1 : 0.55} />
          );
        })}
        {target != null && <line x1={PAD.l} x2={W - PAD.r} y1={y(target)} y2={y(target)} stroke="#7d3a4a" strokeDasharray="5 5" strokeWidth="1.2" />}
        {points.map((_, i) => (
          <rect key={i} x={x(i) - band / 2} y={0} width={band} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
        ))}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 rounded-xl bg-ink px-2.5 py-1 text-xs text-ivory shadow"
          style={{ left: `${(x(hover!) / W) * 100}%`, transform: "translateX(-50%)" }}>
          {h.tip ?? h.label}: <b>{h.value != null ? fmt(h.value) : "-"}{unit}</b>
        </div>
      )}
    </div>
  );
}
