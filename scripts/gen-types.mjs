// Genera src/types/database.ts a partir del esquema REAL del proyecto remoto.
// Ejecútalo después de cada migración: npm run db:types
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { projectRefFrom, readEnvFile } from "./_env.mjs";

const projectRef = projectRefFrom(readEnvFile().VITE_SUPABASE_URL);
const isWin = process.platform === "win32";
const result = spawnSync(
  isWin ? process.env.ComSpec || "cmd.exe" : "npx",
  [...(isWin ? ["/d", "/s", "/c", "npx"] : []), "supabase", "gen", "types", "typescript", "--project-id", projectRef, "--schema", "public"],
  { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 },
);
if (result.status !== 0) {
  process.stderr.write(result.stderr ?? "");
  throw new Error("No se pudieron generar los tipos. ¿Ejecutaste npx supabase login?");
}
const target = new URL("../src/types/database.ts", import.meta.url);
fs.writeFileSync(target, `// Archivo generado con npm run db:types. No lo edites a mano.\n${result.stdout}`);
console.log("Tipos actualizados en src/types/database.ts");
