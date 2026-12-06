import { isAuthApiError } from "@supabase/supabase-js";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { requireSupabase } from "../../lib/supabase";
import { recoveryRedirectUrl } from "./recoveryLink";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    // redirectTo: adónde vuelve el enlace del correo. Supabase solo lo acepta si está en
    // la lista "Redirect URLs" del proyecto; si no, usa la "Site URL" (ver docs/SUPABASE.md).
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: recoveryRedirectUrl(),
    });
    setBusy(false);
    if (error) {
      setError(describeResetError(error));
      return;
    }
    // Supabase responde igual exista o no el correo, para no revelar quién tiene cuenta.
    setSent(true);
  }

  return (
    <main className="login">
      <form className="card" onSubmit={onSubmit}>
        <h1>Recuperar contraseña</h1>
        {sent ? (
          <>
            <p>Si <strong>{email.trim()}</strong> tiene una cuenta, en unos minutos te llegará un correo con un enlace para crear una contraseña nueva.</p>
            <p className="muted">Ábrelo en <strong>este mismo navegador</strong>. Revisa también la carpeta de spam. El enlace caduca en 1 hora y sirve una sola vez.</p>
          </>
        ) : (
          <>
            <p className="muted">Escribe el correo con el que entras y te enviaremos un enlace para crear una contraseña nueva.</p>
            <label>
              Correo
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary" type="submit" disabled={busy}>{busy ? "Enviando…" : "Enviar enlace"}</button>
          </>
        )}
        <Link to="/login" className="muted">Volver a iniciar sesión</Link>
      </form>
    </main>
  );
}

function describeResetError(error: Error): string {
  if (isAuthApiError(error) && error.status === 429) {
    // over_email_send_rate_limit: límite de correos por hora del proyecto.
    // over_request_rate_limit: se pidió otro correo hace muy poco.
    return error.code === "over_email_send_rate_limit"
      ? "Se alcanzó el límite de correos por hora. Inténtalo de nuevo más tarde."
      : "Ya pediste un correo hace muy poco. Espera un minuto e inténtalo de nuevo.";
  }
  return "No se pudo enviar el correo. Revisa tu conexión e inténtalo de nuevo.";
}
