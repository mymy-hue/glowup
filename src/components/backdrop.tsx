"use client";

/** Soft watercolour-style pattern behind the app: little snowflakes, stars and dots in candy pink, coral and caramel. */
export function Backdrop() {
  const flake = (x: number, y: number, c: string, s = 1, rot = 0) => (
    <g key={`f${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} stroke={c} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.85">
      {[0, 60, 120].map((a) => <line key={a} x1="0" y1="-7" x2="0" y2="7" transform={`rotate(${a})`} />)}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={`b${a}`} d="M-2.2 -6.2 L0 -4.2 L2.2 -6.2" transform={`rotate(${a})`} />
      ))}
      <circle r="1.1" fill={c} stroke="none" />
    </g>
  );
  const star = (x: number, y: number, c: string, s = 1) => (
    <path key={`st${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1Z" fill={c} opacity="0.75" />
  );
  const dot = (x: number, y: number, c: string, r = 1.8) => <circle key={`d${x}-${y}`} cx={x} cy={y} r={r} fill={c} opacity="0.6" />;
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full">
      <defs>
        <filter id="bd-wc"><feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="1.5" /></filter>
        <pattern id="bd-p" width="220" height="220" patternUnits="userSpaceOnUse">
          <g filter="url(#bd-wc)">
            {flake(35, 40, "#ee8f9b", 1.1, 10)}{flake(150, 95, "#e8707f", 0.9, -15)}{flake(80, 175, "#d9a066", 1, 25)}{flake(195, 195, "#f29aa6", 0.8)}{flake(190, 25, "#d9a066", 0.7, 30)}
            {star(110, 30, "#d9a066", 1.1)}{star(20, 120, "#ee8f9b", 0.9)}{star(200, 140, "#e8707f", 0.8)}{star(125, 205, "#d9a066", 0.7)}
            {dot(70, 100, "#f29aa6")}{dot(160, 160, "#e9b07a", 1.5)}{dot(15, 205, "#e8707f", 1.4)}{dot(100, 70, "#e9b07a", 1.2)}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#bd-p)" />
    </svg>
  );
}
