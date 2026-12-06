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

### 3.1 "¿Olvidaste tu contraseña?"

Así funciona, de punta a punta:

```
 1. Login → "¿Olvidaste tu contraseña?" (#/recuperar)
 2. La app llama a resetPasswordForEmail(correo, { redirectTo })
       redirectTo = raíz de la app: http://localhost:5174/  o  https://mostachoterex.github.io/AG-Trainer/
       supabase-js guarda en el navegador un secreto ("code verifier") para el paso 4
 3. Supabase envía el correo "Reset your password" con su plantilla por defecto
       enlace: https://TU-PROYECTO.supabase.co/auth/v1/verify?token=...&redirect_to=...
 4. Al abrirlo, Supabase comprueba el token y te devuelve a {redirectTo}?code=XXXX
       supabase-js canjea ese código (usando el secreto del paso 2) por una sesión de "recuperación"
 5. Pantalla #/nueva-contrasena → updateUser({ password }) → entra a la app
```

**Por qué el enlace vuelve con `?code` y no con `#`.** La app usa rutas con `#` (`#/clientes`) para que GitHub Pages funcione sin trucos. En el flujo clásico ("implicit"), Supabase devolvía los tokens en el `#` (`#access_token=...`) y el router los habría tomado por una ruta inexistente. Por eso el cliente usa **`flowType: "pkce"`** (`src/lib/supabase.ts`): con PKCE, Supabase devuelve solo un código de un uso en la parte `?` de la URL, que el router ignora. Además, `src/domain/authRedirect.ts` lee la URL **antes** de que arranque el router, la limpia y abre `#/nueva-contrasena`. Si el enlace caducó, Supabase devuelve `#error_code=otp_expired` y la app muestra "Enlace no válido".

**La única pega de PKCE: hay que abrir el correo en el mismo navegador.** El secreto del paso 2 vive en ese navegador. Si pides el enlace desde Chrome en el PC y lo abres en el celular, el canje falla y verás "Enlace no válido". En iPhone pasa algo parecido con la app instalada en la pantalla de inicio: no comparte datos con Safari.

**Plantilla propia (para más adelante).** `supabase/templates/recovery.html` es un correo en español cuyo enlace vuelve con `?token_hash=...`. Ese enlace funciona en cualquier navegador, y la app ya sabe leerlo. Pero **en el plan gratuito Supabase no deja cambiar las plantillas mientras se use su servidor de correo por defecto**: `config push` responde `entitlement_required` / `auth.email_templates`. Por eso el bloque `email.template` de `config.jsonc` está comentado. Para activarlo: configura un SMTP propio (ver más abajo), descomenta el bloque y ejecuta `npm run db:migrate`.

**Redirect URLs: la lista de direcciones permitidas.** Supabase solo devuelve al entrenador a una dirección que tú hayas autorizado; si `redirectTo` no está en la lista, usa la **Site URL**. Esto evita que alguien fabrique un enlace de recuperación que lleve a una web ajena. Dos conceptos:

| Ajuste | Qué es | Valor en AG Trainer |
|--------|--------|---------------------|
| **Site URL** | Dirección "por defecto" de la app. Se usa si `redirectTo` falta o no está permitido | `https://mostachoterex.github.io/AG-Trainer/` |
| **Redirect URLs** | Lista extra de direcciones permitidas. `/**` significa "esta dirección y cualquier cosa debajo" (incluido `?code=...`) | `https://mostachoterex.github.io/AG-Trainer/**`, `http://localhost:5174/**`, `http://127.0.0.1:5174/**` |

Todo esto está en `supabase/config.jsonc` (`site_url`, `additional_redirect_urls`). Para llevarlo al proyecto:

1. Ejecuta `npm run db:migrate`. En el paso 2/3 (`config push`) la CLI muestra qué va a cambiar: deben salir solo `auth.additional_redirect_urls` y `auth.email.max_frequency`.
2. Compruébalo en el panel, **Authentication → URL Configuration**: verás la Site URL y las tres Redirect URLs. Si falta alguna, agrégala ahí con **Add URL**.
3. Prueba en local: `npm run dev`, abre `http://localhost:5174/#/recuperar`, pide el correo y **ábrelo en el mismo navegador**. Si el enlace te lleva a GitHub Pages en vez de a localhost, es que `http://localhost:5174/**` no está en Redirect URLs.
4. Cuando exista `ag-trainer-prod`, repite los pasos 1 y 2 con ese proyecto enlazado.

**Límite de correos del servidor de Supabase.** Sin configurar un SMTP propio, Supabase usa su servidor de correo de pruebas, que:

- envía como máximo **2 correos por hora en todo el proyecto** (sumando recuperaciones, invitaciones, etc.); al pasarse, la app muestra "Se alcanzó el límite de correos por hora";
- según varias guías, solo entrega a correos de los miembros del equipo de tu organización en Supabase. Con un solo entrenador que además es el dueño del proyecto, no molesta;
- no permite cambiar las plantillas en el plan gratuito (por eso el correo llega en inglés);
- no está pensado para producción: los correos pueden tardar o caer en spam.

Para quitar esos límites hay que conectar un **SMTP propio** (Resend, Brevo, Postmark…) en **Project Settings → Authentication → SMTP Settings**. Entonces el límite pasa a 30 por hora (ajustable en **Authentication → Rate Limits**) y se pueden usar plantillas propias. Además, `max_frequency: "60s"` en `config.jsonc` impide pedir dos correos seguidos al mismo usuario en menos de un minuto, para que un doble clic no gaste el cupo.

--------|--------|---------------------|
| **Site URL** | Dirección "por defecto" de la app. Se usa si `redirectTo` falta o no está permitido | `https://mostachoterex.github.io/AG-Trainer/` |
| **Redirect URLs** | Lista extra de direcciones permitidas. `/**` significa "esta dirección y cualquier cosa debajo" | `https://mostachoterex.github.io/AG-Trainer/**`, `http://localhost:5174/**`, `http://127.0.0.1:5174/**` |

Todo esto ya está en `supabase/config.jsonc` (`site_url`, `additional_redirect_urls`, `email.template.recovery`). Para llevarlo al proyecto:

1. Ejecuta `npm run db:migrate`. El paso 2/3 (`config push`) sube la configuración de Auth, incluida la plantilla del correo. La CLI te muestra las diferencias antes de aplicarlas.
2. Compruébalo en el panel, **Authentication → URL Configuration**: verás la Site URL y las tres Redirect URLs. Si falta alguna, agrégala ahí con **Add URL**.
3. Revisa **Authentication → Emails → Templates → Reset password** (en algunas versiones del panel se llama "Email Templates"). El cuerpo debe contener `?token_hash={{ .TokenHash }}&type=recovery`. Si ves la plantilla en inglés de Supabase, pega ahí el contenido de `supabase/templates/recovery.html` y guarda.
4. Prueba en local: `npm run dev`, abre `http://localhost:5174/#/recuperar`, pide el correo, ábrelo y fija una contraseña nueva. Si el enlace te lleva a GitHub Pages en vez de a localhost, es que `http://localhost:5174/**` no está en Redirect URLs.
5. Cuando exista `ag-trainer-prod`, repite los pasos 1 a 3 con ese proyecto enlazado.

**Límite de correos del servidor de Supabase.** Sin configurar un SMTP propio, Supabase usa su servidor de correo de pruebas, que:

- envía como máximo **2 correos por hora en todo el proyecto** (sumando recuperaciones, invitaciones, etc.); al pasarse, la app muestra "Se alcanzó el límite de correos por hora";
- según varias guías, solo entrega a correos de los miembros del equipo de tu organización en Supabase. Con un solo entrenador que además es el dueño del proyecto, no molesta;
- no está pensado para producción: los correos pueden tardar o caer en spam.

Para quitar esos límites hay que conectar un **SMTP propio** (Resend, Brevo, Postmark…) en **Project Settings → Authentication → SMTP Settings**. Entonces el límite pasa a 30 por hora y se puede subir en **Authentication → Rate Limits**. Para AG Trainer hoy no hace falta. Además, `max_frequency: "60s"` en `config.jsonc` impide pedir dos correos seguidos al mismo usuario en menos de un minuto, para que un doble clic no gaste el cupo.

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

## 9. Publicación en GitHub Pages

1. En GitHub: **Settings → Secrets and variables → Actions**, crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con los valores del proyecto **prod**. Nunca la clave secreta.
2. **Settings → Pages → Source: GitHub Actions**.
3. Cada push a `main` compila y publica con `.github/workflows/deploy-pages.yml`. Si Pages está en "Deploy from a branch", GitHub sirve el `index.html` sin compilar y la página sale en blanco.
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
| El correo de recuperación lleva a GitHub Pages aunque lo pediste en local | Falta `http://localhost:5174/**` en **Authentication → URL Configuration → Redirect URLs** |
| "Enlace no válido" al abrir el correo | Caducó (1 hora), ya se usó, o se abrió en otro navegador distinto al que lo pidió. Pide uno nuevo y ábrelo en el mismo |
| `config push` falla con `entitlement_required` / `auth.email_templates` | El plan gratuito no deja cambiar plantillas sin SMTP propio. Deja comentado `email.template` en `config.jsonc` |
| "Se alcanzó el límite de correos por hora" | El servidor de correo por defecto envía 2 por hora. Espera o configura un SMTP propio |
