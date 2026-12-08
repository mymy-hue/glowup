import type { Pattern } from "@/lib/workouts";

/** Delicate line-art pose per movement pattern (visual instruction aid). */
export function ExerciseArt({ pattern, size = 72 }: { pattern: Pattern; size?: number }) {
  const s = { stroke: "#c4313c", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const head = (cx: number, cy: number) => <circle cx={cx} cy={cy} r="6" fill="#fcd5d8" stroke="#c4313c" strokeWidth="2.5" />;
  const floor = <line x1="8" y1="92" x2="92" y2="92" stroke="#e7b39f" strokeWidth="2" strokeLinecap="round" />;
  const poses: Record<Pattern, React.ReactNode> = {
    squat: <>{head(48, 26)}<path {...s} d="M48 33 L42 56 L58 66 L52 90 M42 56 L28 72 L36 90 M46 40 L66 44" /></>,
    hinge: <>{head(30, 36)}<path {...s} d="M36 40 L64 50 L60 70 L60 90 M64 50 L66 70 L68 90 M44 44 L46 66" /><line x1="38" y1="68" x2="56" y2="68" stroke="#b07a52" strokeWidth="4" strokeLinecap="round" /></>,
    lunge: <>{head(48, 18)}<path {...s} d="M48 25 L48 52 L66 66 L66 90 M48 52 L34 72 L22 86 M48 32 L40 48 M48 32 L56 48" /></>,
    bridge: <>{head(16, 82)}<path {...s} d="M22 84 L40 72 L62 64 L72 78 L72 90 M40 72 L44 88" /><line x1="8" y1="88" x2="30" y2="88" stroke="#e7b39f" strokeWidth="5" strokeLinecap="round" /></>,
    push: <>{head(20, 54)}<path {...s} d="M26 58 L80 76 L90 88 M34 61 L34 88 M48 66 L46 88" /></>,
    pull: <>{head(50, 36)}<path {...s} d="M50 43 L50 70 L42 90 M50 70 L58 90 M50 48 L34 30 L30 14 M50 48 L66 30 L70 14" /><line x1="20" y1="12" x2="80" y2="12" stroke="#b07a52" strokeWidth="4" strokeLinecap="round" /></>,
    press: <>{head(50, 30)}<path {...s} d="M50 37 L50 66 L42 90 M50 66 L58 90 M50 42 L36 36 L36 16 M50 42 L64 36 L64 16" /><circle cx="36" cy="14" r="4" fill="#b07a52" /><circle cx="64" cy="14" r="4" fill="#b07a52" /></>,
    row: <>{head(36, 30)}<path {...s} d="M38 37 L48 64 L70 70 L78 90 M42 46 L60 52 L72 50" /><path d="M74 50 L88 50" stroke="#b07a52" strokeWidth="3" strokeLinecap="round" /></>,
    core: <>{head(18, 74)}<path {...s} d="M24 76 L56 76 L56 56 L70 56 M56 76 L80 66 M30 76 L36 56 M40 76 L48 60" /></>,
    plank: <>{head(18, 62)}<path {...s} d="M24 66 L84 80 L88 90 M28 68 L28 86 L40 86" /></>,
    pilates: <><rect x="10" y="78" width="80" height="8" rx="4" fill="#f3cfc3" />{head(22, 70)}<path {...s} d="M28 72 L52 72 L66 56 L84 50 M52 72 L66 62 L84 58 M34 72 L40 58" /></>,
    walk: <>{head(50, 18)}<path {...s} d="M50 25 L48 54 L60 72 L58 90 M48 54 L40 72 L32 88 M49 32 L60 46 M49 32 L38 46" /></>,
    dance: <>{head(50, 20)}<path {...s} d="M50 27 L52 50 L44 62 L48 90 M44 62 L60 72 L56 90 M51 34 C40 30 34 22 36 12 M51 34 C62 30 68 24 66 14" /><path d="M40 60 Q52 66 64 58" stroke="#e8707f" strokeWidth="2" fill="none" strokeLinecap="round" /></>,
    racket: <>{head(42, 22)}<path {...s} d="M42 29 L44 56 L34 72 L30 90 M44 56 L56 70 L60 90 M43 36 L60 40 L70 32 M43 36 L30 48" /><ellipse cx="76" cy="26" rx="7" ry="9" fill="#f3cfc3" stroke="#b07a52" strokeWidth="2.5" /><circle cx="84" cy="44" r="3" fill="#d9a066" /></>,
    jump: <><path d="M14 86 Q50 96 86 86" stroke="#e7b39f" strokeWidth="4" fill="none" strokeLinecap="round" />{head(50, 14)}<path {...s} d="M50 21 L50 48 L40 62 L44 74 M50 48 L60 62 L56 74 M50 28 L34 18 M50 28 L66 18" /></>,
    stretch: <>{head(50, 22)}<path {...s} d="M50 29 L50 60 L40 90 M50 60 L62 90 M50 36 L32 18 M50 36 L68 18" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="shrink-0 rounded-2xl bg-rose-mist">
      {floor}
      {poses[pattern]}
    </svg>
  );
}
