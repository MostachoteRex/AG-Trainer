# AG Trainer 360° · Arquitectura inicial

Estado: borrador con decisiones del 5 de diciembre de 2026 (ver §13)

Este documento define cómo se construirá AG Trainer como aplicación TypeScript + Supabase, replicando las decisiones de **Cuentas-y-Cuentas** y partiendo del prototipo actual `ag-trainer-360-v8.html`. Las secciones marcadas con **❓ Pregunta abierta** necesitan una respuesta antes o durante la primera fase.

---

## 1. Punto de partida

### 1.1 Qué hay hoy en AG Trainer

`ag-trainer-360-v8.html` es un solo archivo HTML con JavaScript que guarda todo en `localStorage` del navegador (un caso activo + hasta 50 casos archivados). Tiene 9 pestañas:

| # | Pestaña | Qué hace |
|---|---------|----------|
| 01 | Cliente & Motor | Datos del cliente, evaluación (dolor, respuesta 24 h, ROM, irritabilidad, compensación, función, señales de alarma) y **motor de decisión**: PROGRESAR / MANTENER / REDUCIR / DERIVAR |
| 02 | Mapa corporal | Mapa muscular 360° frente/espalda, hallazgos por zona, zonas débiles |
| 03 | Matriz de ejercicios | Biblioteca de ~130 ejercicios (10 regiones, 5 categorías), filtros, imagen propia o enlace |
| 04 | Protocolo | Prescripción: series, reps, RIR, RPE, carga, tempo, descanso, ROM |
| 05 | Sesión real | Lo ejecutado vs. lo prescrito, dolor y técnica por ejercicio; libreta de cargas |
| 06 | Respuesta 24 h | Dolor, función y recuperación al día siguiente; gráfica de evolución del dolor |
| 07 | Historial | Línea de tiempo del caso y casos guardados |
| 08 | Antropometría | Peso, estatura, IMC, cintura, cadera |
| 09 | Nutrición | Grasa corporal, macros, distribución de carbohidratos, alimentos de Colombia |

Además genera un **informe imprimible** y tiene pruebas automáticas en `tests/` (Python + Playwright).

Limitaciones que motivan la migración: los datos viven en un solo navegador, no hay usuarios ni respaldo, no hay varios clientes a la vez de forma ordenada y las imágenes se guardan como base64 dentro de `localStorage`.

### 1.2 Qué se reutiliza de Cuentas-y-Cuentas

Revisado en modo solo lectura (`C:\Users\MostachoteRex\OneDrive\Documentos\Cuentas-y-Cuentas`).

| Área | Cuentas-y-Cuentas | AG Trainer |
|------|-------------------|------------|
| Lenguaje | TypeScript ~7.0, `strict` vía `tsconfig.app.json` (noUnused*, erasableSyntaxOnly, verbatimModuleSyntax) | Igual |
| Framework | React 19 + Vite 8 (SPA) | Igual |
| PWA | `vite-plugin-pwa` con `injectManifest`, `src/sw.ts` propio, actualización solo cuando el usuario pulsa "Actualizar ahora" | Igual (útil en el gimnasio desde el celular) |
| Iconos | `lucide-react` | Igual |
| Estilos | CSS plano (`index.css`, `App.css`), tema oscuro | Igual; se reutiliza la paleta oscura del prototipo |
| Backend | Supabase: Auth + Postgres con RLS + Storage + Edge Functions (Deno) | Igual |
| Cliente Supabase | `src/lib/supabase.ts` con `persistSession`, `autoRefreshToken`, passkeys experimentales y modo demo si no hay variables | Igual |
| Acceso a datos | `src/services/*Service.ts` que encapsula todas las consultas | Igual, un servicio por dominio |
| Tipos | Escritos a mano en `src/types/*.ts` | **Cambio propuesto:** generarlos con `supabase gen types` (ver §8) |
| Migraciones | `supabase/schema.sql` base + `supabase/migrations/AAAAMMDDhhmmss_*.sql` idempotentes | Igual, pero desde el día 1 todo va en `migrations/` |
| Scripts | `scripts/migrate-supabase.mjs` (`npm run db:migrate` / `db:push`) y `scripts/create-users.mjs` con `service_role` solo en variables de sesión | Igual |
| Auth | Correo + contraseña, **sin registro público**; usuarios creados por script o por Edge Function del propietario; login con usuario mapeado a `usuario@VITE_LOGIN_DOMAIN`; passkeys/biometría; bloqueo por inactividad | Igual (ver §5) |
| Lint | `oxlint` con plugins react, typescript, oxc | Igual |
| Tests | No tiene | **Añadir** (ver §9) |
| CI/CD | GitHub Actions → lint + build → GitHub Pages; secretos `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` | `ci.yml` (lint + test + build en cada push/PR) y `deploy-pages.yml` manual hasta que el repo sea público |
| Variables | `.env.example` versionado, `.env`/`.env.local` ignorados | Igual |
| Agentes | `AGENTS.md` + `CLAUDE.md` que lo importa; graphify | Igual |

**Lo que no se copia:** en Cuentas-y-Cuentas toda la interfaz está en un solo `src/App.tsx` de ~6.900 líneas y `react-router-dom` está instalado pero no se usa. AG Trainer tiene 9 pantallas y crecerá, así que se propone dividirlo por funcionalidades desde el inicio y usar el enrutador (§3).

---

## 2. Stack

```
React 19 · TypeScript 7 · Vite 8 · vite-plugin-pwa
react-router-dom 7 · lucide-react
@supabase/supabase-js 2 · Supabase CLI (npx supabase)
oxlint · Vitest · Playwright
Node 22 (igual que el workflow de Cuentas)
```

Se arrancará con las mismas versiones que `Cuentas-y-Cuentas/package.json` para no mezclar comportamientos entre los dos proyectos.

---

## 3. Estructura de carpetas

```
AG-Trainer/
├─ .github/workflows/deploy-pages.yml
├─ docs/ARQUITECTURA.md
├─ legacy/                      ← prototipos HTML v4–v8 y sus tests Python, solo referencia
├─ public/                      ← iconos PWA, favicon, 404.html (SPA en Pages)
├─ scripts/
│  ├─ migrate-supabase.mjs
│  └─ create-users.mjs          ← crea la cuenta del entrenador
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/
│  ├─ seed.sql                  ← biblioteca de ~130 ejercicios + alimentos
│  └─ functions/                ← Edge Functions (Deno)
├─ src/
│  ├─ main.tsx · App.tsx (solo rutas y layout) · sw.ts
│  ├─ lib/        supabase.ts, fechas, números
│  ├─ types/      database.ts (generado) + tipos de dominio
│  ├─ services/   clientsService.ts, exercisesService.ts, protocolsService.ts, ...
│  ├─ domain/     lógica pura sin React ni Supabase: decisionEngine.ts, bodyFat.ts, macros.ts
│  ├─ features/
│  │  ├─ auth/          login, bloqueo
│  │  ├─ clients/       lista y ficha del cliente
│  │  ├─ assessment/    evaluación + motor de decisión
│  │  ├─ body-map/      mapa 360°
│  │  ├─ exercises/     biblioteca
│  │  ├─ protocol/
│  │  ├─ sessions/      sesión real + libreta de cargas
│  │  ├─ followups/     respuesta 24 h
│  │  ├─ anthropometry/
│  │  ├─ nutrition/
│  │  └─ report/        informe imprimible
│  ├─ components/   UI compartida (inputs, tablas, PwaUpdatePrompt)
│  └─ pwa/          updateCoordinator.ts, usePwaUpdate.ts (copiados de Cuentas)
└─ tests/
   ├─ unit/        Vitest (domain/)
   └─ e2e/         Playwright
```

Se usa `HashRouter` (`#/clientes`), que funciona en GitHub Pages sin trucos de `404.html`. Rutas propuestas: `/login`, `/recuperar` y `/nueva-contrasena` (recuperación de contraseña, ver docs/SUPABASE.md §3.1), `/clientes`, `/clientes/:id` con subrutas `evaluacion`, `mapa`, `protocolo`, `sesiones`, `seguimiento`, `historial`, `antropometria`, `nutricion`, `informe`, y `/ejercicios` para la biblioteca. 

---

## 4. Modelo de datos (primera versión)

Basado en el `state` del prototipo. Cada fila lleva `trainer_id` (dueño) para que la RLS sea simple. Todas las tablas tienen `id uuid`, `created_at`, `updated_at`.

```
trainers (profiles)      id = auth.users.id, display_name, role
clients                  trainer_id, dni, name, birth_date|age, goal, phase, notes, archived_at
cases                    client_id, region, side, limitation, provoker, status (abierto/cerrado), opened_at
assessments              case_id, pain 0-10, response_24h 0-10, rom, irritability, compensation,
                         function_status, red_flags, assessed_at
                         + decision (PROGRESAR|MANTENER|REDUCIR|DERIVAR), decision_reason, decision_action, decision_score
zone_findings            case_id, zone, view (F|B), symptom, tolerance, found_at
exercises                trainer_id NULL = biblioteca base · trainer_id = ejercicio propio
                         name, pattern, region, muscles, level, stability, range, restrictions,
                         category, image_path, image_url
protocols                case_id, active, applied_at
protocol_items           protocol_id, exercise_id, position, sets, reps, rir, rpe, load, tempo, rest, rom
sessions                 case_id, protocol_id, performed_at
session_items            session_id, exercise_id, sets, reps, load, rir, rpe, pain, technique, notes
followups                case_id, session_id, pain, function, recovery, notes, recorded_at
load_log (libreta)       client_id, exercise_id, date, sets, reps, weight_kg, note   (volumen = calculado)
anthropometry            client_id, measured_at, weight_kg, height_cm, waist_cm, hip_cm   (IMC = calculado)
nutrition_plans          client_id, profile (S|A|D), phase, body_fat_pct, method, kcal, protein_g,
                         carbs_g, fat_g, calculated_at
case_events (historial)  case_id, kind, summary, at
foods                    catálogo de alimentos de Colombia (solo lectura)
```

Decisiones de diseño:

- **Un cliente puede tener varios casos** (p. ej. hombro derecho en marzo, rodilla en agosto). El prototipo solo maneja un caso activo; aquí el historial pasa a ser real.
- Lo derivable (IMC, volumen, zonas débiles) se calcula en `src/domain/` o en vistas SQL, no se guarda.
- Los valores con listas cerradas (ROM, irritabilidad, función…) van como `check` o `enum` en Postgres, igual que en el prototipo.
- El **historial** (`case_events`) se llena con triggers o desde los servicios cuando se evalúa, se aplica un protocolo, etc.

❓ **Pregunta abierta 1 · Modelo:** ¿confirmas que un cliente puede tener varios casos/lesiones a lo largo del tiempo, o en la práctica siempre es un caso por cliente?

---

## 5. Autenticación y roles

Igual que Cuentas-y-Cuentas:

- Correo/usuario + contraseña con Supabase Auth, **registro público desactivado**.
- El entrenador se crea con `scripts/create-users.mjs` (contraseñas solo en variables de la sesión de PowerShell; la `service_role` nunca va en `VITE_*` ni en Actions).
- Passkeys / biometría del dispositivo y bloqueo por inactividad, reutilizando `deviceBiometrics.ts` y el `AppLock` de Cuentas.

En el MVP **solo el entrenador inicia sesión**. Los clientes son registros, no usuarios.

RLS: cada tabla con `trainer_id` usa la misma política que Cuentas:

```sql
create policy "trainer manages own rows" on public.clients
  for all using (trainer_id = (select auth.uid()))
  with check (trainer_id = (select auth.uid()));
```

Las tablas hijas (`assessments`, `session_items`…) validan el dueño a través del padre o llevan `trainer_id` denormalizado. La biblioteca base de ejercicios (`trainer_id is null`) es de solo lectura para todos los autenticados.

❓ **Pregunta abierta 2 · Usuarios:** ¿AG Trainer lo usará **solo un entrenador** (tú) o varios entrenadores, cada uno con sus clientes? Si son varios, ¿hace falta un rol "propietario" que los cree, como Pablo en Cuentas?

❓ **Pregunta abierta 3 · Acceso del cliente (fase 2):** ¿más adelante el cliente debe entrar para ver su protocolo o registrar la respuesta 24 h? Si sí, el modelo ya lo admite añadiendo `clients.user_id` y políticas de lectura; no cambia el MVP.

---

## 6. Lógica de negocio: cliente, RPC o Edge Function

| Lógica | Dónde | Por qué |
|--------|-------|---------|
| Motor de decisión (PROGRESAR/MANTENER/REDUCIR/DERIVAR) | `src/domain/decisionEngine.ts` (puro) | Funciona sin conexión, se prueba con Vitest. Se guarda el resultado en `assessments` |
| Grasa corporal, macros, distribución de carbohidratos | `src/domain/` | Igual |
| Aplicar protocolo, cerrar caso, copiar protocolo | RPC `security definer` en Postgres | Varias escrituras atómicas, como `delete_shared_expense_group` en Cuentas |
| Crear/eliminar entrenadores (si hay varios) | Edge Function, como `create-managed-profile` | Requiere `service_role` |
| Informe imprimible | Cliente (`window.print()` como hoy) | ❓ ver pregunta 6 |

---

## 7. Archivos (Supabase Storage)

- Bucket **privado** `exercise-media`, ruta `{trainer_id}/{exercise_id}/{archivo}`, políticas en `storage.objects` con `storage.foldername()`, igual que `transaction-receipts` en Cuentas.
- Límite propuesto: imágenes/GIF JPG, PNG, WEBP, GIF de hasta 5 MB. URLs firmadas, sin caché en el service worker.
- Se mantiene la opción de enlace `https://` externo y el pictograma por defecto.

❓ **Pregunta abierta 4 · Videos:** ¿quieres subir **videos** de ejercicios o de la técnica del cliente? El plan gratuito de Supabase tiene 1 GB de Storage y 50 MB por archivo; si hay videos conviene enlazar YouTube/Drive o pasar al plan Pro.

❓ **Pregunta abierta 5 · Fotos del cliente:** ¿se guardarán fotos de progreso o postura del cliente? Son datos sensibles y cambian las reglas de acceso y de consentimiento.

---

## 8. Entornos, migraciones y tipos

- **Dos proyectos Supabase:** `ag-trainer-dev` y `ag-trainer-prod` (plan gratuito permite 2). Cuentas usa uno solo; con datos de salud de clientes reales conviene no probar sobre producción.
- Migraciones en `supabase/migrations/` aplicadas con `npm run db:migrate` (copia de `migrate-supabase.mjs`). Nada se cambia a mano en el SQL Editor de producción.
- `seed.sql` carga la biblioteca de ~130 ejercicios y los alimentos, extraídos de `LIB_RAW` y `seedExercises` del v8.
- Tipos: `npm run db:types` → `npx supabase gen types typescript --project-id … > src/types/database.ts`. Evita que los tipos escritos a mano se desalineen del esquema (en Cuentas `finance.ts` se mantiene manualmente).

✅ **Decidido (7):** no hay casos reales en el v8; no se migra nada.

---

## 9. Calidad y CI

- `npm run lint` (oxlint) y `npm run build` (`tsc -b && vite build`), igual que Cuentas.
- **Nuevo:** `npm test` con **Vitest** para `src/domain/` (motor de decisión, cálculos de grasa y macros). Estas reglas deciden si se progresa o se deriva a un profesional, así que cada regla tendrá su caso de prueba.
- **Nuevo:** Playwright e2e en TypeScript para los flujos clave (login → crear cliente → evaluar → protocolo → sesión → 24 h → informe). Los tests Python actuales quedan en `legacy/` como referencia.
- Workflow `.github/workflows/deploy-pages.yml`: `npm ci` → lint → test → build → deploy a GitHub Pages en cada push a `main`. Opcional: workflow de PR que corre lint + test + build sin desplegar.

---

## 10. Hosting y PWA

- GitHub Pages en `https://<usuario>.github.io/AG-Trainer/`, `base: '/AG-Trainer/'` en `vite.config.ts`.
- Secretos del repo: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (Supabase retira las claves `anon`/`service_role`; AG Trainer usa las nuevas `publishable`/`secret`). Mientras el repo sea privado, el despliegue a Pages queda en manual porque Pages en repos privados exige plan de pago. URL de Pages añadida a las redirecciones permitidas de Supabase Auth.
- PWA instalable (`name: "AG Trainer 360°"`, `lang: es-CO`, tema oscuro), con el mismo flujo de actualización controlada de Cuentas.

❓ **Pregunta abierta 8 · Sin conexión:** ¿el entrenador necesita registrar sesiones **sin internet** en el gimnasio? Cuentas no lo hace (las peticiones a Supabase van siempre por red). Si hace falta, se añade una cola local que sincroniza al volver la conexión; es trabajo extra y conviene decidirlo antes.

---

## 11. Datos de salud y privacidad

AG Trainer guarda dolor, lesiones, señales de alarma, medidas corporales y datos de nutrición de terceros. En Colombia son **datos sensibles** según la Ley 1581 de 2012 (habeas data):

- Registrar el **consentimiento** del cliente (fecha y texto aceptado) en `clients`.
- Permitir exportar y eliminar todos los datos de un cliente.
- RLS en todas las tablas, bucket privado y nada de datos personales en URLs.
- Mantener en la app y el informe el aviso que ya tiene el v8: no es diagnóstico ni tratamiento médico.

---

## 12. Alcance del MVP (entrenador)

Propuesta de fases; ❓ **Pregunta abierta 6 · Alcance** es confirmar o mover módulos.

**Fase 1 · MVP**
1. Base del proyecto: Vite + React + TS, PWA, lint, Vitest, CI a Pages, Supabase dev.
2. Login del entrenador y bloqueo.
3. Clientes: lista, crear, editar, archivar.
4. Evaluación + motor de decisión + historial del caso.
5. Biblioteca de ejercicios (semilla + propios con imagen).
6. Protocolo → sesión real → respuesta 24 h, gráfica de dolor y libreta de cargas.
7. Informe imprimible.

**Fase 2**
8. Mapa muscular 360°.
9. Antropometría y nutrición.

**Fase 3 (si aplica)**
10. Acceso del cliente, varios entrenadores, modo sin conexión, videos.

---

## 13. Decisiones tomadas (5 de diciembre de 2026)

| # | Pregunta | Decisión |
|---|----------|----------|
| 1 | ¿Varios casos por cliente? | **Sí** |
| 2 | ¿Uno o varios entrenadores? | **Uno por ahora**; el modelo conserva `trainer_id` para crecer |
| 3 | ¿El cliente entra a la app? | **No** en el MVP |
| 4 | ¿Videos en Storage? | **No**; solo imágenes/GIF de ejercicios y enlaces externos |
| 5 | ¿Fotos del cliente? | **No** |
| 7 | ¿Migrar casos del v8? | **No**; no hay casos reales. Se descarta `import-legacy.mjs` |
| 8 | ¿Modo sin conexión? | **No** en el MVP |

Siguen abiertas, con la propuesta por defecto mientras tanto:

| # | Pregunta | Propuesta |
|---|----------|-----------|
| 6 | ¿Qué módulos van en el MVP? | Fases de §12 |
| — | ¿GitHub Pages como Cuentas? | Sí, `/AG-Trainer/` |
| — | ¿Dos proyectos Supabase (dev/prod)? | Sí |
