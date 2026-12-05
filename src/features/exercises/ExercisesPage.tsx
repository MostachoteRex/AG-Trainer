import { useEffect, useMemo, useState } from "react";
import { listExercises } from "../../services/exercisesService";
import { EXERCISE_CATEGORIES, REGIONS, type Exercise } from "../../types/domain";

export function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [region, setRegion] = useState("");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listExercises().then(setExercises, (e: unknown) =>
      setError(e instanceof Error ? e.message : "No se pudo cargar la biblioteca."),
    );
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter(
      (e) =>
        (!region || e.region === region) &&
        (!category || e.category === category) &&
        (!q || e.name.toLowerCase().includes(q) || e.muscles.toLowerCase().includes(q)),
    );
  }, [exercises, region, category, query]);

  return (
    <section>
      <h2>Biblioteca de ejercicios <span className="muted">({visible.length})</span></h2>
      <div className="card inline-form">
        <input placeholder="Buscar por nombre o músculo" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">Todas las regiones</option>
          {REGIONS.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas las categorías</option>
          {EXERCISE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <table>
        <thead><tr><th>Ejercicio</th><th>Región</th><th>Patrón</th><th>Músculos</th><th>Nivel</th><th>Categoría</th></tr></thead>
        <tbody>
          {visible.map((e) => (
            <tr key={e.id}>
              <td>{e.name}</td>
              <td>{e.region.replace("_", " ")}</td>
              <td>{e.pattern}</td>
              <td>{e.muscles}</td>
              <td>{e.level}</td>
              <td>{e.category}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
