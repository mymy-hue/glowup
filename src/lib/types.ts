export type Lang = "en" | "fr";

export type KeyDate = { id: string; label: string; date: string; kind: "birthday" | "wedding" | "other"; recurring?: boolean };

export type Profile = {
  name: string;
  language: Lang;
  birthDate?: string;
  sex?: "female" | "male" | "other";
  heightCm?: number;
  startWeightKg?: number;
  startDate: string; // Day 1
  goals: string[]; // ids from GOAL_OPTIONS
  goalNotes?: string;
  beautyGoals?: string;
  dietary: string[]; // ids from DIET_OPTIONS
  dietaryNotes?: string;
  keyDates: KeyDate[];
  waterGoalMl: number;
  proteinGoalG?: number;
  stepsGoal: number;
  sleepGoalH: number;
  trackCalories: boolean;
  tracksCycle: boolean;
  cycleLength: number;
  periodLength: number;
  timezone: string;
  remindersOn: boolean;
  trainingDays: number; // per week
  experience: "beginner" | "intermediate" | "advanced";
  equipment: string[]; // gym, home, reformer, dumbbells, bands
};

export type EntryKind =
  | "food"
  | "drink"
  | "checkin"
  | "workout"
  | "cycle"
  | "beauty"
  | "occasion"
  | "journal"
  | "measurement"
  | "report"
  | "habit"
  | "habit_log";

export type Entry<T = Record<string, unknown>> = {
  id: string;
  kind: EntryKind;
  date: string;
  data: T;
  createdAt: number;
  updatedAt: number;
};

export const MEALS = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner", "evening_snack", "drinks"] as const;
export type Meal = (typeof MEALS)[number];

export type FoodData = {
  meal: Meal;
  time?: string;
  name: string;
  portion?: string;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fibre?: number;
  notes?: string;
  photoId?: string;
  source?: "manual" | "coach";
  confidence?: "low" | "medium" | "high";
};

export const DRINK_TYPES = ["water", "tea", "matcha", "coffee", "milk", "electrolyte", "other"] as const;
export type DrinkData = { type: (typeof DRINK_TYPES)[number]; ml: number; time?: string };

export type CheckinData = {
  weightKg?: number;
  sleepHours?: number;
  sleepQuality?: number; // 1-5
  energy?: number; // 1-5
  mood?: number; // 1-5
  soreness?: number; // 1-5 (5 = very sore)
  stress?: number; // 1-5
  steps?: number;
};

export type SetLog = { reps: number; weight?: number; done: boolean };
export type WorkoutExercise = { exerciseId: string; sets: SetLog[]; note?: string };
export type WorkoutData = {
  title: string;
  templateId?: string;
  category: string;
  exercises: WorkoutExercise[];
  durationMin?: number;
  status: "planned" | "done" | "skipped";
  intensity?: "gentle" | "normal" | "strong";
  notes?: string;
};

export type CycleData = {
  period?: boolean;
  flow?: "none" | "spotting" | "light" | "medium" | "heavy";
  cramps?: number; // 0-3
  breastTenderness?: number;
  bloating?: number;
  appetite?: number;
  cravings?: string;
  mood?: string;
  skin?: string;
  fatigue?: number;
  notes?: string;
};

export type BeautyData = {
  category: string;
  title: string;
  time?: string;
  location?: string;
  notes?: string;
  feelingAfter?: string;
  rating?: number;
  done?: boolean;
};

export type OccasionData = { title: string; type: string; notes?: string; endDate?: string };

export type JournalData = {
  feelings?: string;
  motivation?: number;
  hunger?: number;
  stress?: number;
  cravings?: string;
  symptoms?: string;
  achievements?: string;
  text?: string;
  aiReview?: string;
};

export type MeasurementData = {
  waist?: number;
  hips?: number;
  chest?: number;
  thigh?: number;
  arm?: number;
  photoIds?: string[];
  notes?: string;
};

export type ReportData = { weekStart: string; text: string; generatedBy: "ai" | "summary" };

export const GOAL_OPTIONS = ["recomposition", "muscle", "posture", "strength", "energy", "sleep", "digestion", "hydration", "skin", "event", "stress"] as const;
export const DIET_OPTIONS = ["lactose_light", "lactose_free", "gluten_free", "vegetarian", "vegan", "pescatarian", "no_pork", "halal", "nut_allergy", "low_fodmap"] as const;

export type HabitData = { name: string; emoji: string; archived?: boolean; order?: number };
export type HabitLogData = { habitId: string };
