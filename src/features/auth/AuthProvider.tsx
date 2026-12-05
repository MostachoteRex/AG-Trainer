import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";
import { AuthContext, type AuthState } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: Boolean(supabase) });

  useEffect(() => {
    if (!supabase) return;
    // 1. Sesión guardada en el navegador (si el entrenador ya había entrado).
    void supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    // 2. Cambios posteriores: inicio de sesión, cierre, renovación del token.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
