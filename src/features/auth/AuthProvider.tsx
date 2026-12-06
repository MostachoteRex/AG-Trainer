import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";
import { AuthContext } from "./authContext";
import { pendingRecovery } from "./recoveryLink";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  // Si la app se abrió desde el enlace del correo, empezamos ya en modo recuperación.
  const [recovering, setRecovering] = useState(pendingRecovery?.kind === "token" || pendingRecovery?.kind === "code");

  useEffect(() => {
    if (!supabase) return;
    // 1. Sesión guardada en el navegador (si el entrenador ya había entrado).
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    // 2. Cambios posteriores: inicio de sesión, cierre, renovación del token y
    //    PASSWORD_RECOVERY, que Supabase emite al abrir un enlace de recuperación.
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const endRecovery = useCallback(() => setRecovering(false), []);
  const value = useMemo(() => ({ session, loading, recovering, endRecovery }), [session, loading, recovering, endRecovery]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
