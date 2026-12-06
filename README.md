# AG Trainer 360°

Aplicación para que el entrenador evalúe, prescriba y haga seguimiento del entrenamiento de sus clientes. Reescritura en React + TypeScript + Supabase del prototipo `legacy/ag-trainer-360-v8.html`.

- Arquitectura y decisiones: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)
- Supabase explicado paso a paso: [docs/SUPABASE.md](docs/SUPABASE.md)

## Estado

Base del proyecto lista: login del entrenador con recuperación de contraseña, lista de clientes, biblioteca de 131 ejercicios, motor de decisión con tests y esquema completo del MVP en Supabase. Lo siguiente son las pantallas de caso, evaluación, protocolo, sesión, respuesta 24 h e informe.

## Comandos

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Servidor local en http://localhost:5174 |
| `npm run lint` | Revisión estática (oxlint) |
| `npm test` | Tests unitarios (Vitest) |
| `npm run build` | Comprobación de TypeScript y compilación de producción |
| `npm run db:migrate` | Sube configuración de Auth y migraciones a Supabase |
| `npm run db:push` | Solo migraciones |
| `npm run db:types` | Genera `src/types/database.ts` desde el esquema remoto |
| `npm run users:create` | Crea o actualiza la cuenta del entrenador (ver docs/SUPABASE.md) |

## Estructura

```
src/domain/      lógica pura (motor de decisión, cálculos) con tests
src/features/    una carpeta por pantalla o módulo
src/services/    acceso a Supabase
supabase/        configuración y migraciones
legacy/          prototipos HTML anteriores, solo referencia
```
