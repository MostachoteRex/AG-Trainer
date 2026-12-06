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

// Pestañas principales. Las 9 pestañas del caso (01 Cliente & Motor … 09 Nutrición)
// vivirán dentro de la ficha de cada cliente, en /clientes/:id.
const TABS = [
  { to: "/clientes", label: "01 Clientes", icon: Users },
  { to: "/ejercicios", label: "02 Matriz ejercicios", icon: Dumbbell },
];

function Layout() {
  return (
    <div className="app">
      <header>
        <div className="brand">
          <div>
            <h1>AG TRAINER 360°</h1>
            <p>Evaluación → Decisión → Protocolo → Ejecución → Respuesta 24 h → Nueva decisión</p>
            <p className="sub">Sistema de gestión de carga, tolerancia al ejercicio y seguimiento. No sustituye diagnóstico ni tratamiento médico.</p>
          </div>
          <div className="actions no-print">
            <button type="button" className="btn ghost" onClick={() => void supabase?.auth.signOut()}>
              <LogOut size={16} /> Salir
            </button>
          </div>
        </div>
        <nav className="tabs no-print" aria-label="Secciones">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `tab${isActive ? " active" : ""}`}>
              <Icon size={15} /> {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main><Outlet /></main>
      <footer>AG Trainer 360° · No sustituye diagnóstico ni tratamiento médico.</footer>
    </div>
  );
}

function SetupNotice() {
  return (
    <main className="login">
      <div className="card">
        <h1>Falta configurar Supabase</h1>
        <p>Copia <code>.env.example</code> como <code>.env.local</code>, rellena la URL y la clave publishable de tu proyecto y reinicia <code>npm run dev</code>.</p>
        <p className="sub">Paso a paso en docs/SUPABASE.md.</p>
      </div>
    </main>
  );
}
