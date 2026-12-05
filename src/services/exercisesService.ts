import { requireSupabase } from "../lib/supabase";
import type { Exercise } from "../types/domain";

// Devuelve la biblioteca base (trainer_id null) + los ejercicios propios del entrenador.
// El filtro lo hace la política RLS "trainer reads base and own exercises".
export async function listExercises(): Promise<Exercise[]> {
  const { data, error } = await requireSupabase()
    .from("exercises")
    .select("*")
    .order("region")
    .order("name");
  if (error) throw error;
  return data as Exercise[];
}
