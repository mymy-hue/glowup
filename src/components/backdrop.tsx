"use client";
import { useFestive } from "./mascot";

/** Soft watercolour-style pattern behind the app: tiny blossoms and sprigs (holly and stars in the festive season). */
export function Backdrop() {
  const xmas = useFestive();
  const blossom = (x: number, y: number, c: string, r = 3.2) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} opacity="0.9">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy={-r} rx={r * 0.62} ry={r} fill={c} transform={`rotate(${a})`} />)}
      <circle r={r * 0.45} fill="#e9b07a" />
    </g>
  );
  const sprig = (x: number, y: number, rot: number, c = "#4f8a5f") => (
    <g key={`s${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot})`} opacity="0.7">
      <path d="M0 0 C0 -8 1 -16 0 -22" stroke={c} strokeWidth="1" fill="none" />
      <ellipse cx="-3" cy="-8" rx="3" ry="1.4" fill={c} transform="rotate(-30 -3 -8)" />
      <ellipse cx="3" cy="-13" rx="3" ry="1.4" fill={c} transform="rotate(30 3 -13)" />
      <ellipse cx="-2.5" cy="-18" rx="2.6" ry="1.2" fill={c} transform="rotate(-30 -2.5 -18)" />
    </g>
  );
  const holly = (x: number, y: number, rot: number) => (
    <g key={`h${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot})`} opacity="0.9">
      <path d="M0 0 c-6 -2 -10 1 -12 -2 c3 -1 2 -5 6 -5 c0 -3 4 -3 6 0 c2 2 1 5 0 7z" fill="#2f6b47" />
      <path d="M2 0 c4 -5 9 -4 10 -7 c1 3 5 3 4 7 c3 1 2 5 -1 5 c-3 1 -10 -2 -13 -5z" fill="#3f7a52" />
      <circle cx="1" cy="2" r="2.2" fill="#c4313c" /><circle cx="4" cy="3.5" r="2" fill="#d9474f" />
    </g>
  );
  const star = (x: number, y: number, s = 1) => (
    <path key={`st${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z" fill="#d9a066" opacity="0.7" />
  );
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full">
      <defs>
        <filter id="bd-wc"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="2" /></filter>
        <pattern id="bd-p" width="220" height="220" patternUnits="userSpaceOnUse">
          <g filter="url(#bd-wc)" opacity="0.95">
            {xmas ? <>
              {holly(30, 40, -20)}{holly(150, 120, 25)}{holly(80, 190, 10)}
              {star(110, 30, 1.2)}{star(190, 60)}{star(20, 140, 0.9)}{star(170, 200, 1.1)}
              {blossom(200, 160, "#ee8f9b", 2.6)}{sprig(60, 120, 15, "#3f7a52")}
            </> : <>
              {blossom(30, 30, "#f4a9b2")}{blossom(140, 60, "#f29aa6", 2.8)}{blossom(90, 150, "#e9b08a")}{blossom(190, 190, "#f4a9b2", 2.6)}{blossom(20, 180, "#f29aa6", 2.4)}
              {sprig(70, 70, -12)}{sprig(180, 120, 18)}{sprig(120, 210, -6)}
              {star(110, 110, 0.8)}{star(200, 20, 0.7)}
            </>}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#bd-p)" />
    </svg>
  );
}
