import { requireSupabase } from "../lib/supabase";
import type { Client, NewClient } from "../types/domain";

// No hace falta filtrar por trainer_id: RLS ya devuelve solo los clientes del entrenador
// que inició sesión. Y al insertar, trainer_id se rellena solo (default auth.uid()).

export async function listClients(): Promise<Client[]> {
  const { data, error } = await requireSupabase()
    .from("clients")
    .select("id,trainer_id,dni,full_name,birth_date,goal,phase,notes,consent_at,archived_at,created_at")
    .is("archived_at", null)
    .order("full_name");
  if (error) throw error;
  return data as Client[];
}

export async function createClient(input: NewClient): Promise<Client> {
  const { consent, ...fields } = input;
  const { data, error } = await requireSupabase()
    .from("clients")
    .insert({
      ...fields,
      dni: fields.dni?.trim() || null,
      full_name: fields.full_name.trim(),
      consent_at: consent ? new Date().toISOString() : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Client;
}

export async function archiveClient(id: string): Promise<void> {
  const { error } = await requireSupabase()
    .from("clients")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
