// Tipos de dominio que usa la interfaz.
// Cuando exista el proyecto Supabase, `npm run db:types` genera src/types/database.ts
// a partir del esquema real y estos tipos podrán derivarse de él.

export const REGIONS = [
  "hombro", "columna_lumbar", "cadera", "rodilla", "cervical",
  "torácica", "codo", "muñeca", "tobillo", "pie",
] as const;
export type Region = (typeof REGIONS)[number];

export const GOALS = [
  "Recomposición corporal", "Hipertrofia", "Fuerza", "Rendimiento", "Readaptación", "Movilidad/control",
] as const;
export type Goal = (typeof GOALS)[number];

export const PHASES = [
  "Evaluación inicial", "Control", "Progresión", "Deload", "Retorno al entrenamiento",
] as const;
export type Phase = (typeof PHASES)[number];

export const EXERCISE_CATEGORIES = ["Fuerza", "Movilidad", "Estabilidad y core", "Cardio", "Pliometría"] as const;
export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export type Client = {
  id: string;
  trainer_id: string;
  dni: string | null;
  full_name: string;
  birth_date: string | null;
  goal: Goal;
  phase: Phase;
  notes: string;
  consent_at: string | null;
  archived_at: string | null;
  created_at: string;
};

export type NewClient = Pick<Client, "full_name" | "dni" | "birth_date" | "goal" | "phase" | "notes"> & {
  consent: boolean;
};

export type Exercise = {
  id: string;
  trainer_id: string | null;
  legacy_code: string | null;
  name: string;
  pattern: string;
  region: Region;
  muscles: string;
  level: "Principiante" | "Intermedio" | "Avanzado";
  stability: "Baja" | "Media" | "Alta";
  range_note: string;
  restrictions: string;
  category: ExerciseCategory;
  image_path: string | null;
  image_url: string | null;
};
