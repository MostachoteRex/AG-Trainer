import { Dumbbell, LogOut, Users } from "lucide-react";
import type { ReactNode } from "react";
import { HashRouter, Navigate, NavLink, Outlet, Route, Routes } from "react-router-dom";
import { supabase, supabaseConfigured } from "./lib/supabase";
import { AuthProvider } from "./features/auth/AuthProvider";
import { useAuth } from "./features/auth/authContext";
import { ForgotPasswordPage } from "./features/auth/ForgotPasswordPage";
import { LoginPage } from "./features/auth/LoginPage";
import { ResetPasswordPage } from "./features/auth/ResetPasswordPage";
import { RESET_PASSWORD_ROUTE } from "./domain/authRedirect";
import { ClientsPage } from "./features/clients/ClientsPage";
import { ExercisesPage } from "./features/exercises/ExercisesPage";

// HashRouter (#/clientes) funciona en cualquier hosting estático, incluido GitHub Pages,
// sin trucos de 404.html.
export default function App() {
  if (!supabaseConfigured) return <SetupNotice />;
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/recuperar" element={<ForgotPasswordPage />} />
          <Route path={RESET_PASSWORD_ROUTE} element={<ResetPasswordPage />} />
          <Route element={<RequireSession><Layout /></RequireSession>}>
            <Route path="/clientes" element={<ClientsPage />} />
            <Route path="/ejercicios" element={<ExercisesPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/clientes" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

function RequireSession({ children }: { children: ReactNode }) {
  const { session, loading, recovering } = useAuth();
  if (loading) return <p className="muted center">Cargando…</p>;
  if (!session) return <Navigate to="/login" replace />;
  // La sesión de un enlace de recuperación sirve para fijar la contraseña, no para usar la app.
  if (recovering) return <Navigate to={RESET_PASSWORD_ROUTE} replace />;
  return children;
}

function Layout() {
  return (
    <div className="shell">
      <header>
        <strong>AG Trainer 360°</strong>
        <nav>
          <NavLink to="/clientes"><Users size={16} /> Clientes</NavLink>
          <NavLink to="/ejercicios"><Dumbbell size={16} /> Ejercicios</NavLink>
        </nav>
        <button type="button" onClick={() => void supabase?.auth.signOut()}><LogOut size={16} /> Salir</button>
      </header>
      <main><Outlet /></main>
    </div>
  );
}

function SetupNotice() {
  return (
    <main className="login">
      <div className="card">
        <h1>Falta configurar Supabase</h1>
        <p>Copia <code>.env.example</code> como <code>.env.local</code>, rellena la URL y la clave publishable de tu proyecto y reinicia <code>npm run dev</code>.</p>
        <p className="muted">Paso a paso en docs/SUPABASE.md.</p>
      </div>
    </main>
  );
}
