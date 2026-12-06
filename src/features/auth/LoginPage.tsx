import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { requireSupabase } from "../../lib/supabase";
import { useAuth } from "./authContext";

export function LoginPage() {
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/clientes" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    // No hay registro público: la cuenta del entrenador se crea con scripts/create-trainer.mjs.
    const { error } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError("Correo o contraseña incorrectos.");
  }

  return (
    <main className="login">
      <form className="card" onSubmit={onSubmit}>
        <h1>AG TRAINER 360°</h1>
        <p className="sub" style={{ marginBottom: 16 }}>Gestión de carga, tolerancia al ejercicio y seguimiento.</p>
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div className="notice danger" role="alert" style={{ marginBottom: 11 }}>{error}</div>}
        <button className="btn primary" type="submit" disabled={busy} style={{ width: "100%" }}>{busy ? "Entrando…" : "Entrar"}</button>
        <Link to="/recuperar" className="muted small" style={{ display: "block", marginTop: 12, textAlign: "center" }}>¿Olvidaste tu contraseña?</Link>
      </form>
    </main>
  );
}
