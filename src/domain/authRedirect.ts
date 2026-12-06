// Lectura de la URL con la que el navegador vuelve desde un correo de Supabase Auth.
//
// La app usa HashRouter (#/clientes), así que Supabase NO debe dejar datos en el "#":
// el router los tomaría por una ruta. Por eso el enlace del correo trae sus datos en la
// parte "?" de la URL, que el router ignora:
//   - ?code=...                      → plantilla por defecto de Supabase con flujo PKCE (la que
//                                      se usa hoy: el plan gratuito no deja cambiar plantillas)
//   - ?token_hash=...&type=recovery  → plantilla propia (supabase/templates/recovery.html),
//                                      lista para cuando haya SMTP propio
// Si el enlace caducó, Supabase añade error_code / error_description (en "?" o en "#").

export const RESET_PASSWORD_ROUTE = "/nueva-contrasena";

export type AuthRedirect =
  | { kind: "token"; tokenHash: string }
  | { kind: "code" }
  | { kind: "error"; code: string };

const ERROR_KEYS = ["error", "error_code", "error_description"];
const OWN_KEYS = ["token_hash", "type", ...ERROR_KEYS];

/** Parámetros del "#" solo si no es una ruta del router (#/algo). */
function hashParams(hash: string): URLSearchParams {
  const raw = hash.replace(/^#/, "");
  return raw.startsWith("/") ? new URLSearchParams() : new URLSearchParams(raw);
}

export function parseAuthRedirect(href: string): AuthRedirect | null {
  const url = new URL(href);
  const search = url.searchParams;
  const hash = hashParams(url.hash);

  const errorSource = ERROR_KEYS.some((k) => search.has(k)) ? search : ERROR_KEYS.some((k) => hash.has(k)) ? hash : null;
  if (errorSource) return { kind: "error", code: errorSource.get("error_code") ?? errorSource.get("error") ?? "desconocido" };

  const tokenHash = search.get("token_hash");
  if (tokenHash && search.get("type") === "recovery") return { kind: "token", tokenHash };

  if (search.has("code")) return { kind: "code" };
  return null;
}

/**
 * URL limpia a la que pasar tras leer el enlace: sin los datos del correo y apuntando a
 * la pantalla de nueva contraseña. `code` se conserva porque lo consume supabase-js,
 * que lo borra él mismo después de canjearlo.
 */
export function cleanAuthRedirectUrl(href: string): string {
  const url = new URL(href);
  for (const key of OWN_KEYS) url.searchParams.delete(key);
  url.hash = `#${RESET_PASSWORD_ROUTE}`;
  return url.toString();
}

/** Dirección a la que debe volver el enlace del correo: la raíz de la app, sin "#". */
export function recoveryRedirectTo(origin: string, baseUrl: string): string {
  return new URL(baseUrl, origin).toString();
}
