/** Chic Chic, the white and caramel shih tzu coach. Original soft illustration in the app's palette. */
export function Mascot({ size = 48, mood = "happy", className = "" }: { size?: number; mood?: "happy" | "think" | "wink"; className?: string }) {
  const tan = "#d9b48a", tanDark = "#c29a6e", ink = "#2f2420", fur = "#fffaf3", shade = "#efe5d8";
  const eye = (cx: number, closed: boolean) =>
    closed ? <path d={`M${cx - 5} 60 q5 -4 10 0`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      : <><circle cx={cx} cy="59" r="5.6" fill={ink} /><circle cx={cx + 2} cy="57" r="1.8" fill="#fff" /></>;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="Chic Chic">
      <circle cx="60" cy="60" r="58" fill="#f2e1de" />
      {/* short fluffy caramel ears */}
      <path d="M30 34 C18 36 14 50 18 62 C21 70 29 72 34 66 C38 58 38 44 36 36Z" fill={tan} />
      <path d="M90 34 C102 36 106 50 102 62 C99 70 91 72 86 66 C82 58 82 44 84 36Z" fill={tan} />
      <path d="M22 50 q3 8 7 14 M98 50 q-3 8 -7 14" stroke={tanDark} strokeWidth="1.3" fill="none" opacity="0.7" />
      {/* fluffy white head (scalloped fur edge) */}
      <path d="M60 26 C68 24 76 28 82 33 C88 34 92 40 92 47 C96 53 95 61 92 66 C94 73 90 80 85 84 C83 91 76 96 68 97 C63 100 57 100 52 97 C44 96 37 91 35 84 C30 80 26 73 28 66 C25 61 24 53 28 47 C28 40 32 34 38 33 C44 28 52 24 60 26Z" fill={fur} />
      {/* soft caramel patches around the eyes */}
      <ellipse cx="44" cy="55" rx="11" ry="10" fill={tan} opacity="0.75" />
      <ellipse cx="76" cy="55" rx="11" ry="10" fill={tan} opacity="0.55" />
      {/* fur tufts on forehead */}
      <path d="M52 34 q3 -5 6 0 M60 32 q3 -5 6 0 M47 40 q3 -4 6 0 M64 39 q3 -4 6 0" stroke={shade} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {/* eyes */}
      {eye(45, mood === "think")}
      {eye(75, mood === "wink" || mood === "think")}
      {/* muzzle & beard */}
      <ellipse cx="60" cy="76" rx="18" ry="14" fill={fur} />
      <path d="M44 80 q3 12 16 15 q13 -3 16 -15" fill={fur} stroke={shade} strokeWidth="1.2" />
      <path d="M50 79 l-6 3 M50 82 l-5 5 M70 79 l6 3 M70 82 l5 5" stroke={shade} strokeWidth="1.2" strokeLinecap="round" />
      {/* nose & mouth */}
      <ellipse cx="60" cy="69" rx="6.5" ry="4.8" fill={ink} />
      <ellipse cx="58" cy="67.6" rx="1.9" ry="1.1" fill="#fff" opacity="0.55" />
      <path d="M60 74 v3 M52 78 q8 7 16 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      {mood !== "think" && <path d="M56 80 q4 9 8 0z" fill="#e48f9a" />}
      {/* blush */}
      <ellipse cx="38" cy="72" rx="5" ry="3" fill="#c9979a" opacity="0.4" />
      <ellipse cx="82" cy="72" rx="5" ry="3" fill="#c9979a" opacity="0.4" />
    </svg>
  );
}
