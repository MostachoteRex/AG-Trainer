// Aplica al proyecto Supabase remoto todo lo que está en supabase/.
//   npm run db:migrate   -> configuración de Auth + migraciones
//   npm run db:push      -> solo migraciones
// Requiere haber hecho antes una vez: npx supabase login
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { projectRefFrom, readEnvFile } from "./_env.mjs";

const onlyDatabase = process.argv.includes("--solo-db");
const projectRef = projectRefFrom(readEnvFile().VITE_SUPABASE_URL);
const projectDir = fileURLToPath(new URL("..", import.meta.url));

function run(args, failureMessage) {
  const executable = process.platform === "win32" ? process.env.ComSpec || "cmd.exe" : "npx";
  const executableArgs = process.platform === "win32"
    ? ["/d", "/s", "/c", "npx", "supabase", ...args]
    : ["supabase", ...args];
  const result = spawnSync(executable, executableArgs, {
    cwd: projectDir,
    stdio: "inherit",
    shell: false,
    env: { ...process.env, SUPABASE_YES: "true" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(failureMessage);
}

console.log(`1/3 Enlazando el proyecto Supabase ${projectRef}...`);
run(["link", "--project-ref", projectRef, "--yes"], "No se pudo enlazar. Ejecuta primero: npx supabase login");

if (!onlyDatabase) {
  console.log("2/3 Sincronizando la configuración de Auth (supabase/config.jsonc)...");
  run(["config", "push", "--yes"], "Supabase no pudo aplicar la configuración de Auth.");
} else {
  console.log("2/3 Configuración de Auth omitida (--solo-db).");
}

console.log("3/3 Aplicando las migraciones pendientes de supabase/migrations...");
run(["db", "push", "--remote", "--include-all", "--yes"], "Supabase no pudo aplicar las migraciones.");

run(["migration", "list", "--remote"], "No se pudo verificar el historial de migraciones.");
console.log("Listo: la base de datos remota está al día con el repositorio.");
