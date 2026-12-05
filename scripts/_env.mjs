import fs from "node:fs";

// Lee .env.local (o .env) sin dependencias extra. Solo para scripts de Node.
export function readEnvFile() {
  const envUrl = [".env.local", ".env"]
    .map((name) => new URL(`../${name}`, import.meta.url))
    .find((url) => fs.existsSync(url));
  if (!envUrl) throw new Error("No existe .env.local ni .env. Copia .env.example como .env.local.");
  return Object.fromEntries(
    fs.readFileSync(envUrl, "utf8")
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^['"]|['"]$/g, "")];
      }),
  );
}

// El "project ref" es el subdominio de la URL: https://<ref>.supabase.co
export function projectRefFrom(url) {
  if (!url) throw new Error("Falta VITE_SUPABASE_URL en .env.local.");
  const ref = new URL(url).hostname.split(".")[0];
  if (!/^[a-z]{20}$/.test(ref)) throw new Error("No se pudo obtener un project ref válido de Supabase.");
  return ref;
}
