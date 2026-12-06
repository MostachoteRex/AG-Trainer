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
        <h1>AG Trainer 360°</h1>
        <label>
          Correo
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Contraseña
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
        <Link to="/recuperar" className="muted">¿Olvidaste tu contraseña?</Link>
      </form>
    </main>
  );
}
