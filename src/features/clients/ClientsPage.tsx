import { useCallback, useEffect, useState, type FormEvent } from "react";
import { archiveClient, createClient, listClients } from "../../services/clientsService";
import { GOALS, type Client, type Goal } from "../../types/domain";

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [dni, setDni] = useState("");
  const [goal, setGoal] = useState<Goal>("Recomposición corporal");
  const [consent, setConsent] = useState(false);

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
    setError(null);
    try {
      await createClient({ full_name: fullName, dni, birth_date: null, goal, phase: "Evaluación inicial", notes: "", consent });
      setFullName("");
      setDni("");
      setConsent(false);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el cliente.");
    }
  }

  async function onArchive(client: Client) {
    if (!confirm(`¿Archivar a ${client.full_name}? Se conserva su historial.`)) return;
    await archiveClient(client.id);
    await reload();
  }

  return (
    <section>
      <h2>Clientes</h2>
      <form className="card inline-form" onSubmit={onSubmit}>
        <input placeholder="Nombre completo" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input placeholder="Documento (opcional)" value={dni} onChange={(e) => setDni(e.target.value)} />
        <select value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
          {GOALS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          Autoriza el tratamiento de sus datos de salud
        </label>
        <button className="primary" type="submit">Añadir</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <table>
        <thead><tr><th>Nombre</th><th>Documento</th><th>Objetivo</th><th>Fase</th><th>Consentimiento</th><th /></tr></thead>
        <tbody>
          {clients.map((c) => (
            <tr key={c.id}>
              <td>{c.full_name}</td>
              <td>{c.dni ?? "—"}</td>
              <td>{c.goal}</td>
              <td>{c.phase}</td>
              <td>{c.consent_at ? new Date(c.consent_at).toLocaleDateString("es-CO") : "Pendiente"}</td>
              <td><button type="button" onClick={() => void onArchive(c)}>Archivar</button></td>
            </tr>
          ))}
          {clients.length === 0 && <tr><td colSpan={6} className="muted">Aún no hay clientes.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
