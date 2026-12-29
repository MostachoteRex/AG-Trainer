import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { archiveClient, createClient, listClients } from "../../services/clientsService";
import { GOALS, type Client, type Goal } from "../../types/domain";

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [dni, setDni] = useState("");
  const [goal, setGoal] = useState<Goal>("Recomposición corporal");
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  // El estado `saving` tarda un render en aplicarse; el ref corta en seco un segundo toque inmediato.
  const savingRef = useRef(false);

  const reload = useCallback(
    () =>
      listClients().then(setClients, (e: unknown) =>
        setError(e instanceof Error ? e.message : "No se pudieron cargar los clientes."),
      ),
    [],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await createClient({ full_name: fullName, dni, birth_date: null, goal, phase: "Evaluación inicial", notes: "", consent });
      setFullName("");
      setDni("");
      setConsent(false);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el cliente.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function onArchive(client: Client) {
    if (!confirm(`¿Archivar a ${client.full_name}? Se conserva su historial.`)) return;
    await archiveClient(client.id);
    await reload();
  }

  const withConsent = clients.filter((c) => c.consent_at).length;

  return (
    <section>
      <div className="grid g3" style={{ marginBottom: 14 }}>
        <div className="kpi"><div className="label">Clientes activos</div><div className="value info">{clients.length}</div></div>
        <div className="kpi"><div className="label">Con consentimiento</div><div className="value success">{withConsent}</div></div>
        <div className="kpi"><div className="label">Consentimiento pendiente</div><div className={`value ${clients.length - withConsent ? "warning" : "success"}`}>{clients.length - withConsent}</div></div>
      </div>

      <form className="card" onSubmit={onSubmit}>
        <h2>Nuevo cliente</h2>
        <div className="grid g3">
          <div className="field">
            <label htmlFor="fullName">Nombre completo</label>
            <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="dni">Documento (opcional)</label>
            <input id="dni" value={dni} onChange={(e) => setDni(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="goal">Objetivo</label>
            <select id="goal" value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
              {GOALS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>
        <div className="toolbar" style={{ margin: 0 }}>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            El cliente autoriza el tratamiento de sus datos de salud (Ley 1581 de 2012)
          </label>
          <button className="btn primary" type="submit" disabled={saving} aria-busy={saving}>
            {saving ? "Guardando…" : "Añadir cliente"}
          </button>
        </div>
      </form>

      {error && <div className="notice danger" role="alert" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="card">
        <div className="toolbar"><h2>Clientes</h2><span className="sub">{clients.length} activos</span></div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Nombre</th><th>Documento</th><th>Objetivo</th><th>Fase</th><th>Consentimiento</th><th /></tr></thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.full_name}</strong></td>
                  <td>{c.dni ?? "—"}</td>
                  <td>{c.goal}</td>
                  <td><span className="badge blue">{c.phase}</span></td>
                  <td>
                    {c.consent_at
                      ? <span className="badge green">{new Date(c.consent_at).toLocaleDateString("es-CO")}</span>
                      : <span className="badge amber">Pendiente</span>}
                  </td>
                  <td><button type="button" className="btn ghost" onClick={() => void onArchive(c)}>Archivar</button></td>
                </tr>
              ))}
              {clients.length === 0 && <tr><td colSpan={6} className="muted">Aún no hay clientes. Añade el primero con el formulario de arriba.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
