// Crea (o actualiza) la cuenta del entrenador. El registro público está desactivado,
// así que esta es la única forma de crear usuarios.
//
// En PowerShell, en una sesión temporal (las variables desaparecen al cerrar la ventana):
//   $env:SUPABASE_URL = 'https://<ref>.supabase.co'
//   $env:SUPABASE_SECRET_KEY = 'sb_secret_...'      # NUNCA en .env.local ni en variables VITE_*
//   $env:TRAINER_EMAIL = 'correo@ejemplo.com'
//   $env:TRAINER_NAME = 'Nombre'
//   $env:TRAINER_PASSWORD = '...'
//   npm run users:create
import { createClient } from "@supabase/supabase-js";

const required = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "TRAINER_EMAIL", "TRAINER_NAME", "TRAINER_PASSWORD"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`);

// La clave secreta salta RLS: por eso solo se usa aquí, en tu PC, y nunca en el navegador.
const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const email = process.env.TRAINER_EMAIL.trim().toLowerCase();
const displayName = process.env.TRAINER_NAME.trim();
const password = process.env.TRAINER_PASSWORD;

const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) throw listError;
const existing = list.users.find((user) => user.email?.toLowerCase() === email);

if (existing) {
  const { error } = await admin.auth.admin.updateUserById(existing.id, {
    password,
    user_metadata: { ...existing.user_metadata, display_name: displayName },
  });
  if (error) throw error;
  await admin.from("profiles").update({ display_name: displayName }).eq("id", existing.id);
  console.log(`Entrenador actualizado: ${email}`);
} else {
  // El trigger on_auth_user_created crea su fila en public.profiles automáticamente.
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error) throw error;
  console.log(`Entrenador creado: ${email}`);
}
