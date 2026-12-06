import { useEffect, useMemo, useState } from "react";
import { ExerciseThumb } from "../../components/ExerciseThumb";
import { listExercises } from "../../services/exercisesService";
import { EXERCISE_CATEGORIES, REGIONS, type Exercise } from "../../types/domain";

const regionLabel = (r: string) => r.replace("_", " ");
const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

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
    const q = normalize(query.trim());
    return exercises.filter(
      (e) =>
        (!region || e.region === region) &&
        (!category || e.category === category) &&
        (!q || normalize(`${e.name} ${e.muscles} ${e.pattern}`).includes(q)),
    );
  }, [exercises, region, category, query]);

  return (
    <section>
      <div className="card">
        <div className="toolbar">
          <h2>Matriz de ejercicios</h2>
          <span className="sub">{visible.length} de {exercises.length}</span>
        </div>
        <div className="grid g3">
          <div className="field">
            <label htmlFor="exSearch">Buscar</label>
            <input id="exSearch" placeholder="Nombre, músculo o patrón" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="exRegion">Región</label>
            <select id="exRegion" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">Todas las regiones</option>
              {REGIONS.map((r) => <option key={r} value={r}>{regionLabel(r)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="exCat">Categoría</label>
            <select id="exCat" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Todas las categorías</option>
              {EXERCISE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      {error && <div className="notice danger" role="alert" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="grid g3">
        {visible.map((e) => (
          <div className="exercise" key={e.id}>
            <div style={{ display: "flex", gap: 10 }}>
              <ExerciseThumb exercise={e} />
              <div>
                <h3>{e.name}</h3>
                <div className="meta">
                  <span className="badge">{e.category}</span>
                  <span className="badge blue">{regionLabel(e.region)}</span>
                  <span className="badge">{e.level}</span>
                </div>
              </div>
            </div>
            <div className="sub" style={{ marginTop: 6 }}>
              {e.pattern} · {e.muscles}
              <br />
              Estabilidad: {e.stability} · Restricciones: {e.restrictions || "ninguna"}
            </div>
          </div>
        ))}
      </div>
      {exercises.length > 0 && visible.length === 0 && <div className="notice">No hay ejercicios con ese filtro.</div>}
    </section>
  );
}
