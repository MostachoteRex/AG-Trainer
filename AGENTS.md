# Guía para agentes

- Idioma de la interfaz, comentarios y documentación: español (es-CO).
- Stack: React 19 + Vite + TypeScript + Supabase, igual que Cuentas-y-Cuentas.
- La seguridad de datos vive en RLS (`supabase/migrations`). Nunca filtres por `trainer_id` en el cliente como sustituto de una política.
- Todo cambio de base de datos es una migración nueva; no edites migraciones ya aplicadas.
- La clave secreta de Supabase nunca va en archivos ni en variables `VITE_*`.
- La lógica de negocio pura va en `src/domain/` con tests en `tests/unit/`.
- Antes de terminar: `npm run lint`, `npm test`, `npm run build`.
- `legacy/` es solo referencia del prototipo; no se modifica.
