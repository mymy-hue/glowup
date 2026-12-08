"use client";
import { useEffect, useId, useState } from "react";

/**
 * Chic Chic, the white and caramel shih tzu coach.
 * Original illustration with a soft watercolour finish (SVG turbulence + washes), pink gingham bow.
 */
/** Festive outfit from 1 December to 6 January. */
export function isFestive(d = new Date()): boolean {
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 6);
}

const OVERSAMPLE = 4;

export function Mascot({ size = 48, mood = "happy", className = "", bg = true, festive }: { size?: number; mood?: "happy" | "think" | "wink"; className?: string; bg?: boolean; festive?: boolean }) {
  const auto = useFestive();
  const xmas = festive ?? auto;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const f = (n: string) => `${n}${id}`;
  const ink = "#3a2a24";
  const eye = (cx: number, closed: boolean) =>
    closed ? (
      <path d={`M${cx - 6} 60 q6 -5 12 0`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    ) : (
      <g>
        <ellipse cx={cx} cy="60" rx="6.4" ry="6.8" fill={`url(#${f("eye")})`} />
        <circle cx={cx + 2.2} cy="57.4" r="2.1" fill="#fff" />
        <circle cx={cx - 2} cy="62.6" r="0.9" fill="#fff" opacity="0.7" />
      </g>
    );
  return (
    // Drawn 4x larger then scaled down, so the watercolour filters stay sharp on retina screens.
    <span className={`block shrink-0 overflow-hidden ${className}`} style={{ width: size, height: size }} role="img" aria-label="Chic Chic">
    <svg width={size * OVERSAMPLE} height={size * OVERSAMPLE} viewBox="0 0 120 120" aria-hidden style={{ transform: `scale(${1 / OVERSAMPLE})`, transformOrigin: "0 0", display: "block" }}>
      <defs>
        <filter id={f("wc")} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={f("fluff")} x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={f("wash")}><feGaussianBlur stdDeviation="2.2" /></filter>
        <radialGradient id={f("head")} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#fffdf8" /><stop offset="70%" stopColor="#fbf3e8" /><stop offset="100%" stopColor="#efdfcc" />
        </radialGradient>
        <radialGradient id={f("ear")} cx="40%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#e2bf95" /><stop offset="60%" stopColor="#c99868" /><stop offset="100%" stopColor="#a87a52" />
        </radialGradient>
        <radialGradient id={f("eye")} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#6b4a3a" /><stop offset="55%" stopColor="#2f201a" /><stop offset="100%" stopColor="#1e1411" />
        </radialGradient>
        <radialGradient id={f("bg")} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#fff4ee" /><stop offset="100%" stopColor="#f9cfd2" />
        </radialGradient>
        <pattern id={f("tartan")} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#b84a48" />
          <rect x="0" width="3" height="8" fill="#3f5f4a" opacity="0.55" />
          <rect y="0" width="8" height="3" fill="#3f5f4a" opacity="0.55" />
          <rect x="5" width="0.8" height="8" fill="#f1d9a7" opacity="0.7" />
          <rect y="5" width="8" height="0.8" fill="#f1d9a7" opacity="0.7" />
        </pattern>
        <radialGradient id={f("hat")} cx="40%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#d4625e" /><stop offset="100%" stopColor="#9e3a3c" />
        </radialGradient>
        <pattern id={f("ging")} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#f7dcdc" />
          <rect width="2" height="4" fill="#e8a9ae" opacity="0.55" />
          <rect width="4" height="2" fill="#e8a9ae" opacity="0.55" />
        </pattern>
      </defs>

      {bg && <circle cx="60" cy="60" r="58" fill={`url(#${f("bg")})`} />}

      <g filter={`url(#${f("wc")})`}>
        {/* chest fluff */}
        <path d="M30 120 C30 96 42 88 60 88 C78 88 90 96 90 120Z" fill="#fbf3e8" filter={`url(#${f("fluff")})`} />
        {/* ears: short, fluffy, caramel */}
        <path d="M33 36 C19 38 14 52 17 66 C19 76 28 80 35 74 C40 66 41 48 38 38Z" fill={`url(#${f("ear")})`} filter={`url(#${f("fluff")})`} />
        <path d="M87 36 C101 38 106 52 103 66 C101 76 92 80 85 74 C80 66 79 48 82 38Z" fill={`url(#${f("ear")})`} filter={`url(#${f("fluff")})`} />
        {/* head */}
        <ellipse cx="60" cy="62" rx="31" ry="32" fill={`url(#${f("head")})`} filter={`url(#${f("fluff")})`} />
        {/* caramel watercolour washes: forehead + around eyes */}
        <g filter={`url(#${f("wash")})`} opacity="0.85">
          <path d="M40 46 C42 36 52 32 58 34 C56 44 54 52 50 60 C44 62 38 56 40 46Z" fill="#d8b085" />
          <path d="M80 46 C78 36 68 32 62 34 C64 44 66 52 70 60 C76 62 82 56 80 46Z" fill="#dcb68c" opacity="0.8" />
          <ellipse cx="60" cy="36" rx="7" ry="5" fill="#e3c39d" opacity="0.6" />
        </g>
        {/* muzzle */}
        <ellipse cx="60" cy="77" rx="17" ry="13" fill="#fffdf8" filter={`url(#${f("fluff")})`} />
        <g stroke="#e4d4c0" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M50 76 q-6 1 -10 5" /><path d="M50 79 q-5 3 -8 8" /><path d="M70 76 q6 1 10 5" /><path d="M70 79 q5 3 8 8" />
          <path d="M44 50 q3 -2 6 -1" /><path d="M70 49 q3 -1 6 1" />
        </g>
      </g>

      {/* eyes */}
      {eye(46, mood === "think")}
      {eye(74, mood === "wink" || mood === "think")}
      {/* nose */}
      <ellipse cx="60" cy="70" rx="6.6" ry="5" fill={ink} />
      <ellipse cx="57.8" cy="68.4" rx="2.2" ry="1.2" fill="#fff" opacity="0.5" />
      {/* mouth + tongue */}
      <path d="M60 75 v2.5 M53.5 79 q6.5 5.5 13 0" stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {mood !== "think" && <path d="M57 81 q3 8 6 0z" fill="#ec9aa5" />}
      {/* blush */}
      <ellipse cx="38" cy="73" rx="5" ry="3" fill="#eaa6ac" opacity="0.35" filter={`url(#${f("wash")})`} />
      <ellipse cx="82" cy="73" rx="5" ry="3" fill="#eaa6ac" opacity="0.35" filter={`url(#${f("wash")})`} />

      {xmas ? (
        <g filter={`url(#${f("wc")})`}>
          {/* tartan scarf */}
          <path d="M34 92 C44 100 76 100 86 92 C88 96 88 100 86 103 C74 110 46 110 34 103 C32 100 32 96 34 92Z" fill={`url(#${f("tartan")})`} />
          <path d="M70 100 L74 118 L82 116 L78 99Z" fill={`url(#${f("tartan")})`} />
          <path d="M74 118 l1.5 2 M77 117.5 l1.5 2 M80 117 l1.5 2" stroke="#b84a48" strokeWidth="1" />
          {/* santa hat */}
          <path d="M34 40 C36 22 52 12 66 14 C78 16 88 24 96 18 C98 26 92 34 86 40Z" fill={`url(#${f("hat")})`} />
          <circle cx="97" cy="17" r="6" fill="#fffaf2" filter={`url(#${f("fluff")})`} />
          <path d="M30 42 C44 34 76 34 90 42 C91 46 89 50 87 50 C72 43 48 43 33 50 C30 49 29 46 30 42Z" fill="#fffaf2" filter={`url(#${f("fluff")})`} />
          {/* holly sprig on the hat */}
          <path d="M40 38 c-6 -2 -10 1 -12 -2 c3 -1 2 -5 6 -5 c0 -3 4 -3 6 0 c2 2 1 5 0 7z" fill="#4f7a5a" />
          <path d="M44 38 c4 -5 9 -4 10 -7 c1 3 5 3 4 7 c3 1 2 5 -1 5 c-3 1 -10 -2 -13 -5z" fill="#5f8a68" />
          <circle cx="42" cy="40" r="2.3" fill="#c0393b" /><circle cx="45.5" cy="41.5" r="2.1" fill="#d0484a" /><circle cx="41.2" cy="40.2" r="0.6" fill="#fff" opacity="0.7" />
        </g>
      ) : (
        <>
      {/* pink gingham bow */}
          <g filter={`url(#${f("wc")})`} transform="translate(60 97)">
        <path d="M0 0 C-6 -8 -20 -9 -20 0 C-20 9 -6 8 0 0Z" fill={`url(#${f("ging")})`} stroke="#d98f97" strokeWidth="0.8" />
        <path d="M0 0 C6 -8 20 -9 20 0 C20 9 6 8 0 0Z" fill={`url(#${f("ging")})`} stroke="#d98f97" strokeWidth="0.8" />
        <path d="M-2 2 L-7 14 L-3 12 M2 2 L7 14 L3 12" fill="#f0c5c8" stroke="#d98f97" strokeWidth="0.8" strokeLinejoin="round" />
        <ellipse cx="0" cy="0" rx="3.6" ry="4" fill="#e8a9ae" stroke="#d98f97" strokeWidth="0.8" />
      </g>
        </>
      )}
    </svg>
    </span>
  );
}

/** Client-only check so server and client render the same first frame. */
export function useFestive(): boolean {
  const [v, setV] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setV(isFestive()), []);
  return v;
}
