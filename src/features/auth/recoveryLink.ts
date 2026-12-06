import { cleanAuthRedirectUrl, parseAuthRedirect, recoveryRedirectTo, type AuthRedirect } from "../../domain/authRedirect";
import { requireSupabase } from "../../lib/supabase";

// Se lee UNA sola vez, al cargar el módulo y antes de que HashRouter mire la URL.
// Así el router nunca ve "#error_code=..." ni "?token_hash=..." y abre directamente
// la pantalla de nueva contraseña.
export const pendingRecovery: AuthRedirect | null =
  typeof window === "undefined" ? null : parseAuthRedirect(window.location.href);

if (pendingRecovery) {
  window.history.replaceState(window.history.state, "", cleanAuthRedirectUrl(window.location.href));
}

/** Dirección a la que vuelve el enlace del correo (localhost en desarrollo, Pages en producción). */
export const recoveryRedirectUrl = () => recoveryRedirectTo(window.location.origin, import.meta.env.BASE_URL);

let verification: Promise<boolean> | null = null;

/**
 * Convierte el enlace del correo en una sesión temporal de recuperación.
 * Se memoriza porque el token solo sirve una vez y React (StrictMode) monta dos veces.
 * Devuelve true si hay sesión con la que cambiar la contraseña.
 */
export function verifyRecoveryLink(): Promise<boolean> {
  verification ??= (async () => {
    const auth = requireSupabase().auth;
    if (pendingRecovery?.kind === "token") {
      // Plantilla propia: canjeamos el token del correo. Funciona en cualquier navegador.
      const { error } = await auth.verifyOtp({ token_hash: pendingRecovery.tokenHash, type: "recovery" });
      return !error;
    }
    if (pendingRecovery?.kind === "code") {
      // Plantilla por defecto + PKCE: supabase-js canjea ?code= al arrancar. Solo funciona
      // en el mismo navegador que pidió el correo (ahí guardó el "code verifier").
      const { error } = await auth.initialize();
      if (error) return false;
      const { data } = await auth.getSession();
      return Boolean(data.session);
    }
    return false;
  })();
  return verification;
}
