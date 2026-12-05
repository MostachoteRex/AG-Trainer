import { createClient } from "@supabase/supabase-js";

// Estas dos variables llegan desde .env.local (en tu PC) o desde los secretos de GitHub (en CI).
// Son públicas: lo que protege los datos son las políticas RLS de la base de datos.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = Boolean(url && publishableKey);

// Un único cliente para toda la app. Guarda la sesión en el navegador y renueva
// el token automáticamente, así el entrenador no tiene que volver a iniciar sesión.
export const supabase = supabaseConfigured
  ? createClient(url!, publishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase() {
  if (!supabase)
    throw new Error("Supabase no está configurado. Copia .env.example como .env.local.");
  return supabase;
}
