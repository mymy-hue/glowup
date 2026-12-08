import type { CheckinData, CycleData, Lang } from "./types";

export type Pattern = "squat" | "hinge" | "lunge" | "bridge" | "push" | "pull" | "press" | "row" | "core" | "plank" | "pilates" | "walk" | "stretch" | "dance" | "racket" | "jump";

export type Exercise = {
  id: string;
  pattern: Pattern;
  name: { en: string; fr: string };
  cues: { en: string[]; fr: string[] };
  sets: number;
  reps: string;
  loaded: boolean;
};

const ex = (id: string, pattern: Pattern, en: string, fr: string, cuesEn: string[], cuesFr: string[], sets = 3, reps = "10-12", loaded = true): Exercise => ({
  id, pattern, name: { en, fr }, cues: { en: cuesEn, fr: cuesFr }, sets, reps, loaded,
});

export const EXERCISES: Exercise[] = [
  ex("hip_thrust", "bridge", "Barbell hip thrust", "Hip thrust à la barre",
    ["Upper back on the bench, feet hip-width", "Drive through heels, ribs down", "Squeeze glutes 1 s at the top"],
    ["Haut du dos sur le banc, pieds largeur de hanches", "Poussez dans les talons, côtes basses", "Serrez les fessiers 1 s en haut"], 4, "8-12"),
  ex("goblet_squat", "squat", "Goblet squat", "Squat goblet",
    ["Hold the weight at your chest", "Sit between your hips, knees track toes", "Tall chest, stand up through mid-foot"],
    ["Tenez la charge contre la poitrine", "Descendez entre les hanches, genoux dans l'axe", "Buste droit, remontez par le milieu du pied"]),
  ex("rdl", "hinge", "Romanian deadlift", "Soulevé de terre roumain",
    ["Soft knees, push hips back", "Keep weights close to legs, neutral spine", "Stop when hamstrings stretch, then stand tall"],
    ["Genoux souples, hanches vers l'arrière", "Charges près des jambes, dos neutre", "Arrêtez à l'étirement des ischios, puis redressez-vous"]),
  ex("bulgarian_split_squat", "lunge", "Bulgarian split squat", "Squat bulgare",
    ["Back foot on a bench", "Lower straight down, slight forward lean", "Push through the front heel"],
    ["Pied arrière sur un banc", "Descendez verticalement, buste légèrement penché", "Poussez dans le talon avant"], 3, "8-10"),
  ex("leg_press", "squat", "Leg press", "Presse à cuisses",
    ["Feet high and wide for glutes", "Lower with control", "Do not lock the knees"],
    ["Pieds hauts et écartés pour les fessiers", "Descendez avec contrôle", "Ne verrouillez pas les genoux"]),
  ex("cable_kickback", "hinge", "Cable glute kickback", "Kickback fessier à la poulie",
    ["Hinge slightly, brace core", "Kick back and up, no lower-back arch", "Slow return"],
    ["Penchez-vous légèrement, gainage", "Poussez la jambe en arrière sans cambrer", "Retour lent"], 3, "12-15"),
  ex("hip_abduction", "bridge", "Hip abduction machine", "Machine abducteurs",
    ["Sit tall or lean slightly forward", "Push knees out with control", "Pause at the end"],
    ["Assise droite ou légèrement penchée", "Écartez les genoux avec contrôle", "Marquez une pause"], 3, "15"),
  ex("walking_lunge", "lunge", "Walking lunges", "Fentes marchées",
    ["Long stride, torso tall", "Back knee hovers above floor", "Drive through the front foot"],
    ["Grand pas, buste droit", "Le genou arrière frôle le sol", "Poussez sur le pied avant"], 3, "10 / leg"),
  ex("lat_pulldown", "pull", "Lat pulldown", "Tirage vertical",
    ["Shoulders down, chest up", "Pull elbows to your ribs", "Control the bar up"],
    ["Épaules basses, poitrine ouverte", "Tirez les coudes vers les côtes", "Remontez avec contrôle"]),
  ex("seated_row", "row", "Seated cable row", "Tirage horizontal assis",
    ["Sit tall, slight knee bend", "Squeeze shoulder blades together", "Do not shrug"],
    ["Assise droite, genoux légèrement fléchis", "Serrez les omoplates", "Ne haussez pas les épaules"]),
  ex("db_row", "row", "One-arm dumbbell row", "Rowing haltère un bras",
    ["Hand and knee on bench, flat back", "Row elbow to hip", "Lower slowly"],
    ["Main et genou sur le banc, dos plat", "Tirez le coude vers la hanche", "Redescendez lentement"]),
  ex("face_pull", "pull", "Face pull", "Face pull",
    ["Rope at eye level", "Pull to your face, elbows high", "Great for posture"],
    ["Corde à hauteur des yeux", "Tirez vers le visage, coudes hauts", "Excellent pour la posture"], 3, "12-15"),
  ex("db_shoulder_press", "press", "Dumbbell shoulder press", "Développé épaules haltères",
    ["Ribs down, glutes engaged", "Press up and slightly in", "Lower to ear level"],
    ["Côtes basses, fessiers engagés", "Poussez vers le haut", "Redescendez à hauteur des oreilles"]),
  ex("pushup", "push", "Push-up (incline if needed)", "Pompes (inclinées si besoin)",
    ["Body in one line", "Elbows at 45°", "Chest to bench or floor"],
    ["Corps aligné", "Coudes à 45°", "Poitrine vers le banc ou le sol"], 3, "8-12", false),
  ex("chest_press", "push", "Dumbbell chest press", "Développé couché haltères",
    ["Shoulder blades tucked", "Lower to chest level", "Press without locking"],
    ["Omoplates serrées", "Descendez au niveau de la poitrine", "Poussez sans verrouiller"]),
  ex("band_pull_apart", "pull", "Band pull-apart", "Écartés à l'élastique",
    ["Arms straight at shoulder height", "Open the band to your chest", "Posture finisher"],
    ["Bras tendus à hauteur d'épaules", "Ouvrez l'élastique jusqu'à la poitrine", "Finisher posture"], 2, "15-20", false),
  ex("dead_bug", "core", "Dead bug", "Dead bug",
    ["Low back pressed to the floor", "Extend opposite arm and leg", "Exhale as you reach"],
    ["Bas du dos plaqué au sol", "Tendez bras et jambe opposés", "Expirez en allongeant"], 3, "8 / side", false),
  ex("plank", "plank", "Forearm plank", "Planche sur avant-bras",
    ["Elbows under shoulders", "Squeeze glutes, ribs down", "Breathe steadily"],
    ["Coudes sous les épaules", "Fessiers serrés, côtes basses", "Respirez calmement"], 3, "30-45 s", false),
  ex("side_plank", "plank", "Side plank", "Planche latérale",
    ["Stack hips and shoulders", "Lift hips high", "Hold and breathe"],
    ["Hanches et épaules alignées", "Montez les hanches", "Tenez en respirant"], 3, "20-30 s / side", false),
  ex("pallof_press", "core", "Pallof press", "Pallof press",
    ["Stand side-on to the cable", "Press out, resist rotation", "Slow and controlled"],
    ["De profil à la poulie", "Poussez devant, résistez à la rotation", "Lent et contrôlé"], 3, "10 / side"),
  ex("bird_dog", "core", "Bird dog", "Bird dog",
    ["Hands under shoulders, knees under hips", "Reach opposite arm and leg", "Keep hips level"],
    ["Mains sous les épaules, genoux sous les hanches", "Allongez bras et jambe opposés", "Bassin stable"], 3, "8 / side", false),
  ex("reformer_footwork", "pilates", "Reformer footwork", "Footwork au reformer",
    ["Neutral pelvis", "Press out through heels, then toes", "Control the carriage in"],
    ["Bassin neutre", "Poussez par les talons puis les orteils", "Contrôlez le retour du chariot"], 1, "10 each position", false),
  ex("reformer_hundred", "pilates", "The hundred", "Le hundred",
    ["Head and shoulders lifted", "Pump arms, breathe in 5, out 5", "Modify with knees bent"],
    ["Tête et épaules décollées", "Battez des bras, inspirez 5, expirez 5", "Genoux pliés si besoin"], 1, "100 pumps", false),
  ex("reformer_bridge", "bridge", "Reformer bridging", "Pont au reformer",
    ["Feet on footbar", "Peel spine up bone by bone", "Roll down slowly"],
    ["Pieds sur la barre", "Déroulez la colonne vertèbre par vertèbre", "Redescendez lentement"], 2, "10", false),
  ex("reformer_rowing", "row", "Reformer rowing", "Rowing au reformer",
    ["Sit tall", "Open arms wide with control", "Shoulders away from ears"],
    ["Assise droite", "Ouvrez les bras avec contrôle", "Épaules loin des oreilles"], 2, "10", false),
  ex("reformer_side_leg", "pilates", "Side-lying leg series", "Série jambes allongée sur le côté",
    ["Long body, hips stacked", "Lift and lower with control", "Small circles to finish"],
    ["Corps allongé, hanches alignées", "Montez et descendez avec contrôle", "Petits cercles pour finir"], 2, "10 / side", false),
  ex("incline_walk", "walk", "Incline treadmill walk", "Marche inclinée sur tapis",
    ["Incline 6-12%, brisk pace", "Don't hold the rails", "You should be able to talk"],
    ["Inclinaison 6-12 %, rythme soutenu", "Ne tenez pas les barres", "Vous devez pouvoir parler"], 1, "25-40 min", false),
  ex("outdoor_walk", "walk", "Outdoor walk", "Marche en extérieur",
    ["Comfortable brisk pace", "Relaxed shoulders", "Enjoy daylight"],
    ["Rythme soutenu et confortable", "Épaules détendues", "Profitez de la lumière du jour"], 1, "30-60 min", false),
  ex("belly_dance", "dance", "Belly dance class", "Cours de danse orientale",
    ["Soft knees, tall spine", "Isolate hips and chest, shoulders relaxed", "Small controlled moves first, bigger as you warm up"],
    ["Genoux souples, colonne grandie", "Isolez bassin et poitrine, épaules détendues", "Petits mouvements contrôlés d'abord, plus amples ensuite"], 1, "45-60 min", false),
  ex("pickleball", "racket", "Pickleball", "Pickleball",
    ["Warm up ankles, hips and shoulders first", "Ready stance: knees bent, paddle up", "Short steps, don't lunge for every ball"],
    ["Échauffez chevilles, hanches et épaules", "Position prête : genoux fléchis, raquette haute", "Petits pas, ne vous jetez pas sur chaque balle"], 1, "45-90 min", false),
  ex("ems_session", "squat", "EMS training session", "Séance EMS",
    ["Only with a certified coach, intensity they set", "At most one session a week, with recovery days around it", "Drink well before and after, skip it if unwell, pregnant or with a pacemaker"],
    ["Uniquement avec un coach certifié, qui règle l'intensité", "Au maximum une séance par semaine, avec de la récupération autour", "Buvez bien avant et après ; évitez si malade, enceinte ou avec un pacemaker"], 1, "20 min", false),
  ex("trampoline", "jump", "Trampoline fitness", "Trampoline fitness",
    ["Land softly through the whole foot", "Core lightly engaged, tall posture", "Take breaks, empty your bladder before"],
    ["Réception douce sur tout le pied", "Centre légèrement engagé, posture droite", "Faites des pauses, allez aux toilettes avant"], 1, "30-45 min", false),
  ex("mobility_flow", "stretch", "Mobility & stretching flow", "Mobilité et étirements",
    ["Cat-cow, hip flexor stretch, thoracic rotations", "Slow breathing", "No pain, only gentle tension"],
    ["Chat-vache, étirement fléchisseurs, rotations thoraciques", "Respiration lente", "Pas de douleur, tension douce"], 1, "15-20 min", false),
  ex("chest_opener", "stretch", "Doorway chest opener", "Ouverture pectoraux à la porte",
    ["Forearm on the frame", "Step through gently", "Counteracts desk posture"],
    ["Avant-bras contre le cadre", "Avancez doucement", "Compense la posture assise"], 2, "30 s / side", false),
];

export const EX_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export type Template = { id: string; category: string; name: { en: string; fr: string }; exercises: string[]; durationMin: number };

export const TEMPLATES: Template[] = [
  { id: "lower_glutes", category: "lower", name: { en: "Lower body & glutes", fr: "Bas du corps & fessiers" }, durationMin: 55, exercises: ["hip_thrust", "goblet_squat", "rdl", "bulgarian_split_squat", "hip_abduction", "cable_kickback"] },
  { id: "upper_back", category: "upper", name: { en: "Upper body & back (posture)", fr: "Haut du corps & dos (posture)" }, durationMin: 50, exercises: ["lat_pulldown", "seated_row", "db_shoulder_press", "chest_press", "face_pull", "band_pull_apart"] },
  { id: "core", category: "core", name: { en: "Core strength", fr: "Renforcement du centre" }, durationMin: 25, exercises: ["dead_bug", "plank", "side_plank", "pallof_press", "bird_dog"] },
  { id: "full_body", category: "full", name: { en: "Full body", fr: "Corps complet" }, durationMin: 50, exercises: ["goblet_squat", "rdl", "db_row", "pushup", "walking_lunge", "plank"] },
  { id: "reformer", category: "pilates", name: { en: "Reformer Pilates", fr: "Pilates reformer" }, durationMin: 50, exercises: ["reformer_footwork", "reformer_hundred", "reformer_bridge", "reformer_rowing", "reformer_side_leg"] },
  { id: "walk", category: "cardio", name: { en: "Walking / treadmill", fr: "Marche / tapis" }, durationMin: 40, exercises: ["incline_walk"] },
  { id: "belly_dance", category: "dance", name: { en: "Belly dance", fr: "Danse orientale" }, durationMin: 60, exercises: ["belly_dance", "mobility_flow"] },
  { id: "pickleball", category: "sport", name: { en: "Pickleball", fr: "Pickleball" }, durationMin: 60, exercises: ["pickleball"] },
  { id: "ems", category: "ems", name: { en: "EMS session", fr: "Séance EMS" }, durationMin: 20, exercises: ["ems_session"] },
  { id: "trampoline", category: "jump", name: { en: "Trampoline", fr: "Trampoline" }, durationMin: 40, exercises: ["trampoline"] },
  { id: "outdoor_walk", category: "cardio", name: { en: "Outdoor walk", fr: "Marche en extérieur" }, durationMin: 45, exercises: ["outdoor_walk"] },
  { id: "rest", category: "rest", name: { en: "Rest & recovery", fr: "Repos & récupération" }, durationMin: 20, exercises: ["mobility_flow", "chest_opener", "outdoor_walk"] },
];
export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

/** Activities from the profile ("Where do you train?") that have their own session template. */
const ACTIVITY_TEMPLATE: Record<string, string> = { belly_dance: "belly_dance", pickleball: "pickleball", ems: "ems", trampoline: "trampoline", walking: "outdoor_walk" };

/** Weekly split based on training days and the person's activities. Index 0 = Monday. */
export function suggestedWeek(days: number, equipment: string[] = []): string[] {
  const week = baseWeek(days).slice();
  if (equipment.length && !equipment.includes("reformer")) for (let i = 0; i < 7; i++) if (week[i] === "reformer") week[i] = "core";
  const extras = equipment.map((e) => ACTIVITY_TEMPLATE[e]).filter(Boolean);
  // EMS at most once a week; others fill the walk slots, then a rest day if there are more activities than walks.
  const slots = [...week.keys()].filter((i) => week[i] === "walk");
  const restSlots = [...week.keys()].filter((i) => week[i] === "rest" && i !== 6);
  extras.forEach((tpl, n) => {
    const i = slots[n] ?? restSlots[n - slots.length];
    if (i != null) week[i] = tpl;
  });
  return week;
}

function baseWeek(days: number): string[] {
  const plans: Record<number, string[]> = {
    2: ["full_body", "walk", "rest", "full_body", "walk", "reformer", "rest"],
    3: ["lower_glutes", "walk", "upper_back", "rest", "full_body", "walk", "rest"],
    4: ["lower_glutes", "upper_back", "walk", "reformer", "lower_glutes", "walk", "rest"],
    5: ["lower_glutes", "upper_back", "core", "lower_glutes", "reformer", "walk", "rest"],
  };
  return plans[Math.min(5, Math.max(2, days))];
}

export type Readiness = { score: number; level: "gentle" | "normal" | "strong"; reasons: string[] };

/** Readiness from today's check-in and cycle symptoms. Never prescribes extra exercise. */
export function readiness(c: CheckinData | undefined, cyc: CycleData | undefined): Readiness {
  let score = 3;
  const reasons: string[] = [];
  if (c?.sleepHours != null) {
    if (c.sleepHours < 6) { score -= 1; reasons.push("low_sleep"); }
    else if (c.sleepHours >= 7.5) { score += 0.5; reasons.push("good_sleep"); }
  }
  if (c?.energy != null) {
    if (c.energy <= 2) { score -= 1; reasons.push("low_energy"); }
    else if (c.energy >= 4) { score += 0.5; reasons.push("high_energy"); }
  }
  if (c?.soreness != null && c.soreness >= 4) { score -= 1; reasons.push("sore"); }
  if (c?.stress != null && c.stress >= 4) { score -= 0.5; reasons.push("stress"); }
  if (cyc) {
    if ((cyc.cramps ?? 0) >= 2) { score -= 1; reasons.push("cramps"); }
    if ((cyc.fatigue ?? 0) >= 2) { score -= 0.5; reasons.push("fatigue"); }
    if (cyc.flow === "heavy") { score -= 0.5; reasons.push("heavy_flow"); }
  }
  const level = score <= 2 ? "gentle" : score >= 3.5 ? "strong" : "normal";
  return { score, level, reasons };
}

/** Adjust a session's prescription for readiness. Gentle = fewer sets, lighter loads. */
export function adaptSets(defaultSets: number, level: Readiness["level"]): number {
  if (level === "gentle") return Math.max(1, defaultSets - 1);
  return defaultSets;
}

export function exName(id: string, lang: Lang) {
  return EX_BY_ID[id]?.name[lang] ?? id;
}
