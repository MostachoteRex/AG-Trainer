# Supabase en AG Trainer · guía para entender y aprender

Esta guía explica **qué es cada pieza de Supabase, por qué está así en AG Trainer y cómo ponerla en marcha**, paso a paso. Está escrita para leerla de arriba abajo la primera vez y luego volver a la sección que necesites.

---

## 1. Qué es Supabase, en una frase por pieza

Supabase es un "backend ya hecho": te da un servidor con base de datos, usuarios y archivos sin que tengas que programar un servidor propio. Las piezas que usamos:

| Pieza | Qué es | En AG Trainer sirve para |
|-------|--------|--------------------------|
| **Postgres** | Una base de datos SQL de verdad (tablas, relaciones, reglas) | Guardar clientes, casos, evaluaciones, protocolos, sesiones… |
| **API automática (PostgREST)** | Supabase convierte cada tabla en una API web. No escribes endpoints | El navegador hace `supabase.from("clients").select()` y recibe los datos |
| **Auth** | Sistema de usuarios: login, contraseñas, sesiones, tokens | El inicio de sesión del entrenador |
| **RLS (Row Level Security)** | Reglas dentro de Postgres que dicen qué filas puede ver o cambiar cada usuario | Que cada entrenador vea solo sus clientes |
| **Storage** | Almacén de archivos con permisos | Imágenes propias de ejercicios |
| **Edge Functions** | Pequeñas funciones de servidor (Deno/TypeScript) | Aún no hacen falta; se usarán para operaciones que necesiten la clave secreta |
| **CLI** (`npx supabase`) | Programa de terminal para manejar el proyecto desde el repo | Aplicar migraciones, generar tipos, subir configuración |

### El dibujo mental

```
 Navegador (React)                         Supabase
 ─────────────────                         ────────────────────────────────────
 supabase.from("clients").select()  ──►  API ──► Postgres
     + token del usuario (JWT)                    │
                                                  └─ RLS: ¿trainer_id = auth.uid()?
                                                       sí → devuelve la fila
                                                       no → la fila "no existe"
```

La idea más importante de todo el documento: **el navegador habla directamente con la base de datos**. No hay un servidor nuestro en medio que revise permisos. Por eso **la seguridad vive en la base de datos (RLS)**, no en el código de React.

---

## 2. Las claves: cuál es pública y cuál nunca se comparte

En el panel de Supabase (**Project Settings → API Keys**) verás dos tipos de clave:

| Clave | Formato | ¿Dónde va? | ¿Qué puede hacer? |
|-------|---------|-----------|-------------------|
| **Publishable** | `sb_publishable_...` | En `.env.local` como `VITE_SUPABASE_PUBLISHABLE_KEY` y en los secretos de GitHub. Termina dentro del JavaScript que descarga el navegador | Solo lo que RLS permita al usuario que inició sesión |
| **Secret** | `sb_secret_...` | **Solo** en una variable temporal de PowerShell cuando ejecutas `npm run users:create`. Nunca en archivos, nunca en `VITE_*`, nunca en GitHub | Todo: se salta RLS |

> Supabase está retirando las claves antiguas `anon` y `service_role` (las que usa Cuentas-y-Cuentas) en favor de `publishable` y `secret`. Funcionan igual; AG Trainer ya nace con las nuevas. Cuentas-y-Cuentas tendrá que migrar en algún momento.

¿Por qué la publishable puede ser pública? Porque por sí sola no da acceso a nada: un visitante sin sesión no ve ninguna fila, porque todas las políticas RLS exigen un usuario autenticado. Es como la dirección de un edificio: saberla no te deja entrar a los apartamentos.

Todo lo que empieza por `VITE_` se incrusta en el código del navegador al compilar. Regla práctica: **si una variable empieza por `VITE_`, asume que el mundo la puede leer**.

---

## 3. Auth: cómo entra el entrenador

1. El registro público está **desactivado** (`"enable_signup": false` en `supabase/config.jsonc`). Nadie puede crearse una cuenta desde la app.
2. La cuenta del entrenador se crea con `scripts/create-trainer.mjs`, que usa la clave secreta desde tu PC.
3. Al crear el usuario en `auth.users`, un **trigger** de Postgres (`on_auth_user_created`) inserta automáticamente su fila en `public.profiles`.
4. En la app, `signInWithPassword` devuelve una **sesión**: un token JWT que dice "soy el usuario X" y caduca en 1 hora. `supabase-js` lo guarda en el navegador y lo renueva solo (`persistSession` y `autoRefreshToken` en `src/lib/supabase.ts`).
5. Cada petición a la base de datos lleva ese token. Dentro de Postgres, la función `auth.uid()` lee el token y devuelve el id del usuario. Esa función es la base de todas las reglas RLS.

Además exigimos contraseñas de al menos 10 caracteres con mayúsculas, minúsculas y números.

---

## 4. La base de datos y RLS, con ejemplos del esquema

El esquema está en `supabase/migrations/20261205000000_initial_schema.sql`. Tres ideas:

### 4.1 Cada fila tiene dueño

```sql
trainer_id uuid not null default auth.uid()
```

Cuando el entrenador inserta un cliente, **no envía** `trainer_id`: Postgres lo rellena solo con su id. Así es imposible olvidarlo o falsificarlo desde el navegador.

### 4.2 RLS: la regla de oro

```sql
alter table public.clients enable row level security;

create policy "trainer manages own clients" on public.clients
  for all to authenticated
  using (trainer_id = (select auth.uid()))        -- qué filas puede VER, cambiar o borrar
  with check (trainer_id = (select auth.uid()));  -- qué filas puede CREAR o dejar tras un cambio
```

- Con RLS activado y **sin** políticas, una tabla no devuelve nada a nadie. Cada política abre una puerta concreta.
- `using` filtra las filas existentes; `with check` valida las filas nuevas o modificadas.
- Por eso en `clientsService.ts` no hay ningún `.eq("trainer_id", …)`: el filtro lo pone la base de datos, aunque alguien manipule el código del navegador.
- `(select auth.uid())` entre paréntesis es un truco de rendimiento: Postgres lo calcula una vez por consulta en vez de una vez por fila.

### 4.3 Claves foráneas compuestas: que nadie cuelgue datos de un padre ajeno

```sql
foreign key (client_id, trainer_id) references public.clients (id, trainer_id)
```

Un caso no solo apunta a un cliente: apunta al par (cliente, entrenador). Si alguien intentara crear un caso con su propio `trainer_id` pero el `client_id` de otro entrenador, la base de datos lo rechaza. Lo comprobamos en una base de prueba: el segundo entrenador no ve los clientes del primero y no puede colgarle casos.

### 4.4 La biblioteca de ejercicios

`exercises.trainer_id` puede ser `null`: esos son los 131 ejercicios base del prototipo, visibles para todos y que nadie puede modificar desde la app. Los ejercicios que crees tú llevarán tu `trainer_id`. Mira las cuatro políticas de `exercises` para ver cómo se separan lectura y escritura.

### 4.5 Reglas de datos (check)

```sql
pain smallint not null check (pain between 0 and 10)
```

Las listas cerradas del prototipo (ROM, irritabilidad, regiones…) se validan en la base de datos. Aunque falle el formulario, Postgres no guarda un dolor de 15/10.

---

## 5. Storage: las imágenes de ejercicios

- Bucket `exercise-media`, **privado**, máximo 5 MB, solo JPG, PNG, WEBP y GIF.
- Ruta obligatoria: `{trainer_id}/{exercise_id}/{archivo}`. Las políticas comparan la primera carpeta con `auth.uid()`, así cada entrenador solo lee y sube en su carpeta.
- Al ser privado, la app pide **URLs firmadas** que caducan, en vez de enlaces públicos permanentes.

---

## 6. Migraciones: la base de datos también vive en Git

Una **migración** es un archivo `.sql` con fecha en el nombre que describe un cambio en la base de datos. Reglas:

1. **Nunca cambies tablas a mano** en el SQL Editor de producción. Todo cambio es un archivo nuevo en `supabase/migrations/`.
2. Una migración ya aplicada **no se edita**. Si te equivocaste, crea otra que lo corrija.
3. Supabase guarda en una tabla interna qué migraciones ya aplicó; `db push` solo aplica las pendientes.

Crear una nueva:

```powershell
npx supabase migration new nombre_descriptivo
```

Esto crea `supabase/migrations/AAAAMMDDhhmmss_nombre_descriptivo.sql` vacío para que escribas el SQL.

La biblioteca de ejercicios está en una migración (`..._exercise_library_seed.sql`) y no en `seed.sql` porque también tiene que existir en producción, y `seed.sql` solo se usa en bases locales.

---

## 7. Tipos de TypeScript generados

`npm run db:types` lee el esquema real del proyecto remoto y escribe `src/types/database.ts`. Así, si una columna cambia de nombre, TypeScript te avisa en vez de fallar en producción. Ejecútalo **después de cada migración**. Mientras no exista el proyecto, la app usa los tipos escritos a mano de `src/types/domain.ts`.

---

## 8. Puesta en marcha, paso a paso

### Paso 1 · Crear los proyectos (una vez)

1. Entra a [supabase.com/dashboard](https://supabase.com/dashboard) y crea **`ag-trainer-dev`** (pruebas). Región: la más cercana (p. ej. São Paulo, `sa-east-1`). Guarda la contraseña de la base de datos en tu gestor de contraseñas.
2. Más adelante, cuando haya algo que publicar, crea **`ag-trainer-prod`** igual.

¿Por qué dos? Para poder probar migraciones y borrar datos sin tocar los datos reales de tus clientes. El plan gratuito permite dos proyectos activos.

### Paso 2 · Conectar la app

1. Copia `.env.example` como `.env.local`.
2. En el panel: **Project Settings → API Keys**. Copia la **Project URL** y la clave **publishable** en `.env.local`.

### Paso 3 · Iniciar sesión en la CLI (una vez por PC)

```powershell
npx supabase login
```

Abre el navegador para autorizar la CLI con tu cuenta de Supabase.

### Paso 4 · Aplicar configuración y migraciones

Antes, si quieres ver qué se va a aplicar sin cambiar nada (un "ensayo"):

```powershell
npx supabase db push --remote --dry-run
```

`--remote` importa: la CLI nueva apunta por defecto a una base local en Docker, y nosotros trabajamos contra el proyecto en la nube. Después, para aplicarlo de verdad:

```powershell
npm run db:migrate
```

Hace tres cosas: enlaza la carpeta con tu proyecto, sube la configuración de Auth (`config.jsonc`: registro cerrado, contraseñas fuertes, URLs permitidas) y aplica las migraciones pendientes. Después verás las tablas en **Table Editor** y los 131 ejercicios en `exercises`.

### Paso 5 · Generar los tipos

```powershell
npm run db:types
```

### Paso 6 · Crear tu usuario de entrenador

En una ventana de PowerShell (las variables desaparecen al cerrarla). La clave secreta está en **Project Settings → API Keys → Secret keys**:

```powershell
$env:SUPABASE_URL = 'https://TU-PROYECTO.supabase.co'
$env:SUPABASE_SECRET_KEY = 'sb_secret_...'
$env:TRAINER_EMAIL = 'tu-correo@ejemplo.com'
$env:TRAINER_NAME = 'Tu nombre'
$env:TRAINER_PASSWORD = 'UnaContraseñaLarga123'
npm run users:create
```

### Paso 7 · Probar

```powershell
npm run dev
```

Abre `http://localhost:5174`, entra con tu correo y contraseña, crea un cliente y revisa la biblioteca de ejercicios. En el panel de Supabase, **Table Editor → clients**, verás la fila con tu `trainer_id`.

### Ejercicio para ver RLS en acción

En el panel, **SQL Editor**, ejecuta `select * from clients;`: verás todos los clientes, porque el SQL Editor entra como administrador y se salta RLS. En la app solo ves los tuyos. Esa diferencia es exactamente lo que protege RLS.

---

## 9. Publicación (cuando el repo sea público)

1. En GitHub: **Settings → Secrets and variables → Actions**, crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con los valores del proyecto **prod**. Nunca la clave secreta.
2. **Settings → Pages → Source: GitHub Actions**.
3. En `.github/workflows/deploy-pages.yml`, activa el disparador `push` a `main` (está indicado en el archivo). Mientras el repo sea privado, Pages exige un plan de pago, así que el despliegue queda en manual.
4. La URL `https://mostachoterex.github.io/AG-Trainer/` ya está como `site_url` en `config.jsonc`.

---

## 10. Errores frecuentes

| Síntoma | Causa probable |
|---------|----------------|
| La app muestra "Falta configurar Supabase" | No existe `.env.local` o falta reiniciar `npm run dev` |
| Login correcto pero las listas salen vacías | Las migraciones no se aplicaron (`npm run db:migrate`) o la tabla no tiene política para ese caso |
| `new row violates row-level security policy` | Intentas escribir una fila cuyo `trainer_id` no es el tuyo |
| `violates foreign key constraint` al crear un caso | El cliente no existe o es de otro entrenador |
| `db push` pide contraseña | Es la contraseña de la base de datos del Paso 1 |
| La CLI dice que no estás autenticado | Repite `npx supabase login` |
