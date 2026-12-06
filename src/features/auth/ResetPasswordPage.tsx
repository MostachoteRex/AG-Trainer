import { isAuthApiError } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { passwordProblems } from "../../domain/password";
import { requireSupabase } from "../../lib/supabase";
import { useAuth } from "./authContext";
import { pendingRecovery, verifyRecoveryLink } from "./recoveryLink";

type LinkState = "verificando" | "valido" | "invalido";

export function ResetPasswordPage() {
  const { session, loading, endRecovery } = useAuth();
  const navigate = useNavigate();
  const [linkState, setLinkState] = useState<LinkState>(() =>
    pendingRecovery?.kind === "error" ? "invalido" : pendingRecovery ? "verificando" : "valido",
  );
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (linkState !== "verificando") return;
    let active = true;
    void verifyRecoveryLink().then((ok) => {
      // Enlace inválido: salimos del modo recuperación para que el login normal siga funcionando.
      if (!ok) endRecovery();
      if (active) setLinkState(ok ? "valido" : "invalido");
    });
    return () => { active = false; };
  }, [linkState, endRecovery]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = passwordProblems(password, confirmation);
    setProblems(found);
    if (found.length) return;
    setBusy(true);
    // Con la sesión de recuperación, updateUser cambia la contraseña sin pedir la anterior.
    const { error } = await requireSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setProblems([describeUpdateError(error)]);
      return;
    }
    endRecovery();
    navigate("/clientes", { replace: true });
  }

  if (linkState === "invalido") {
    return (
      <Shell title="Enlace no válido">
        <p>El enlace caducó, ya se usó o se abrió en un navegador distinto al que lo pidió. Pide uno nuevo y ábrelo en el mismo navegador.</p>
        <Link to="/recuperar">Pedir un enlace nuevo</Link>
      </Shell>
    );
  }
  if (linkState === "verificando" || loading) return <p className="muted center">Comprobando el enlace…</p>;
  if (!session) {
    return (
      <Shell title="Sesión no encontrada">
        <p>Para cambiar la contraseña abre el enlace que te llegó por correo.</p>
        <Link to="/recuperar">Pedir un enlace nuevo</Link>
      </Shell>
    );
  }

  return (
    <main className="login">
      <form className="card" onSubmit={onSubmit}>
        <h1>Nueva contraseña</h1>
        <p className="muted">Mínimo 10 caracteres, con mayúsculas, minúsculas y números.</p>
        {/* Campo oculto: ayuda al gestor de contraseñas a asociarla con el correo correcto. */}
        <input type="email" autoComplete="username" value={session.user.email ?? ""} readOnly hidden />
        <label>
          Contraseña nueva
          <input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label>
          Repite la contraseña
          <input type="password" autoComplete="new-password" required value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </label>
        {problems.length > 0 && (
          <ul className="error" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        )}
        <button className="primary" type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
      </form>
    </main>
  );
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="login">
      <div className="card">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}

function describeUpdateError(error: Error): string {
  if (isAuthApiError(error)) {
    if (error.code === "same_password") return "La contraseña nueva debe ser distinta de la anterior.";
    if (error.code === "weak_password") return "Supabase considera la contraseña débil. Prueba con una más larga.";
    if (error.status === 401 || error.status === 403) return "La sesión de recuperación caducó. Pide un enlace nuevo.";
  }
  return "No se pudo guardar la contraseña. Inténtalo de nuevo.";
}
