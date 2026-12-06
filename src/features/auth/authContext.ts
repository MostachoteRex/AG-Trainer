import type { Session } from "@supabase/supabase-js";
import { createContext, useContext } from "react";

export type AuthState = {
  session: Session | null;
  loading: boolean;
  /** true mientras el entrenador llegó desde un enlace de recuperación y aún no fija su contraseña. */
  recovering: boolean;
  endRecovery: () => void;
};

export const AuthContext = createContext<AuthState>({ session: null, loading: true, recovering: false, endRecovery: () => {} });

export const useAuth = () => useContext(AuthContext);
