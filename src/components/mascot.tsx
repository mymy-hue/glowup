/** Chic Chic, the brown and white shih tzu coach. Original soft illustration in the app's palette. */
export function Mascot({ size = 48, mood = "happy", className = "" }: { size?: number; mood?: "happy" | "think" | "wink"; className?: string }) {
  const brown = "#9a6b4f", brownDark = "#7a5038", ink = "#3b2a24", fur = "#fffaf3";
  const eye = (cx: number, closed: boolean) =>
    closed ? <path d={`M${cx - 5} 64 q5 -4 10 0`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      : <><circle cx={cx} cy="63" r="5.2" fill={ink} /><circle cx={cx + 1.8} cy="61" r="1.7" fill="#fff" /></>;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="Chic Chic">
      <circle cx="60" cy="60" r="58" fill="#f2e1de" />
      {/* long flowing ears */}
      <path d="M26 42 C10 52 10 84 20 100 C28 108 38 100 36 88 C34 72 38 56 40 48Z" fill={brown} />
      <path d="M94 42 C110 52 110 84 100 100 C92 108 82 100 84 88 C86 72 82 56 80 48Z" fill={brown} />
      <path d="M20 70 q4 14 10 24 M100 70 q-4 14 -10 24" stroke={brownDark} strokeWidth="1.4" fill="none" opacity="0.6" />
      {/* head */}
      <ellipse cx="60" cy="62" rx="32" ry="30" fill={fur} />
      {/* brown patches around eyes and crown */}
      <path d="M32 54 C34 40 46 34 56 38 C52 46 50 56 46 64 C40 66 33 62 32 54Z" fill={brown} />
      <path d="M88 54 C86 40 74 34 64 38 C68 46 70 56 74 64 C80 66 87 62 88 54Z" fill={brown} />
      {/* white blaze */}
      <path d="M56 38 C58 50 62 50 64 38 C62 34 58 34 56 38Z" fill={fur} />
      {/* topknot with bow */}
      <path d="M52 34 C50 22 58 16 60 16 C62 16 70 22 68 34 C64 30 56 30 52 34Z" fill={brown} />
      <path d="M50 26 l10 4 l-10 4z M70 26 l-10 4 l10 4z" fill="#7d3a4a" />
      <circle cx="60" cy="30" r="2.6" fill="#5f2b38" />
      {/* eyes */}
      {eye(46, mood === "think")}
      {eye(74, mood === "wink" || mood === "think")}
      {/* muzzle & beard */}
      <ellipse cx="60" cy="80" rx="17" ry="13" fill={fur} />
      <path d="M46 84 q4 12 14 14 q10 -2 14 -14" fill={fur} stroke="#ebdfd0" strokeWidth="1.2" />
      <path d="M52 90 l-2 6 M60 92 v6 M68 90 l2 6" stroke="#ebdfd0" strokeWidth="1.2" strokeLinecap="round" />
      {/* nose & mouth */}
      <ellipse cx="60" cy="74" rx="5.5" ry="4" fill={ink} />
      <ellipse cx="58.5" cy="72.8" rx="1.6" ry="1" fill="#fff" opacity="0.6" />
      <path d="M60 78 v3 M53 82 q7 6 14 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      {mood !== "think" && <path d="M57.5 84 q2.5 5 5 0z" fill="#d98a8f" />}
      {/* blush */}
      <ellipse cx="40" cy="76" rx="5" ry="3" fill="#c9979a" opacity="0.45" />
      <ellipse cx="80" cy="76" rx="5" ry="3" fill="#c9979a" opacity="0.45" />
    </svg>
  );
}
